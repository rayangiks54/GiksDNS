"""SNI / Host relay proxy (v0.3.0). Stdlib only, never terminates TLS.

The app owns host ports 443 and 80:

- 443: peek at the TLS ClientHello SNI. Panel domain (or no SNI) is
  forwarded raw to Caddy (which terminates TLS for the panel) with a
  PROXY-protocol v1 line prepended so Caddy sees the real client IP.
  Authorized clients asking for an enabled smart domain are relayed to
  the real origin (resolved directly via upstream DNS, bypassing our own
  smart answers). Everything else is closed.
- 80: same idea with the HTTP Host header. This also carries the ACME
  HTTP-01 challenge for the panel domain through to Caddy untouched.

Relayed TLS is opaque bytes end to end; we only read the plaintext SNI /
Host routing hints. Game traffic on UDP is NOT proxied (it goes direct).
"""
import ipaddress
import os
import secrets
import selectors
import socket
import struct
import threading
import time

from . import dns_wire
from .smartdns import SmartDNS

MAX_PEEK = 65536
RELAY_IDLE_TIMEOUT = 180


# --------------------------------------------------------------------------
# ClientHello / HTTP Host parsing (pure functions, unit-tested)
# --------------------------------------------------------------------------
def parse_client_hello_sni(data):
    """Return (status, sni): status in ok/incomplete/invalid/no_sni.

    `ok` means an SNI hostname was found; `no_sni` a well-formed
    ClientHello without server_name; `incomplete` needs more bytes;
    `invalid` is not a TLS ClientHello at all.
    """
    if len(data) < 5:
        return "incomplete", None
    if data[0] != 0x16:  # TLS handshake record
        return "invalid", None
    # Reassemble the handshake message across TLS records (a
    # ClientHello may be fragmented over several records).
    body = b""
    offset = 0
    hs_len = None
    while True:
        if len(data) < offset + 5:
            return ("invalid", None) if len(data) >= MAX_PEEK \
                else ("incomplete", None)
        if data[offset] != 0x16:
            return "invalid", None
        record_len = struct.unpack(">H", data[offset + 3:offset + 5])[0]
        if record_len > 18432:
            return "invalid", None
        if len(data) < offset + 5 + record_len:
            return ("invalid", None) if len(data) >= MAX_PEEK \
                else ("incomplete", None)
        body += data[offset + 5:offset + 5 + record_len]
        offset += 5 + record_len
        if hs_len is None:
            if len(body) < 4 or body[0] != 0x01:  # ClientHello
                return "invalid", None
            hs_len = int.from_bytes(body[1:4], "big")
            if hs_len > MAX_PEEK:
                return "invalid", None
        if len(body) >= 4 + hs_len:
            break
        if offset >= len(data):
            return ("invalid", None) if len(data) >= MAX_PEEK \
                else ("incomplete", None)
    body = body[4:4 + hs_len]
    try:
        pos = 2 + 32  # client_version + random
        if pos >= len(body):
            return "invalid", None
        pos += 1 + body[pos]  # session id
        if pos + 2 > len(body):
            return "invalid", None
        pos += 2 + struct.unpack(">H", body[pos:pos + 2])[0]  # cipher suites
        if pos >= len(body):
            return "invalid", None
        pos += 1 + body[pos]  # compression methods
        if pos + 2 > len(body):
            return "no_sni", None  # no extensions
        ext_total = struct.unpack(">H", body[pos:pos + 2])[0]
        pos += 2
        end = pos + ext_total
        if end > len(body):
            return "invalid", None
        while pos + 4 <= end:
            ext_type, ext_len = struct.unpack(">HH", body[pos:pos + 4])
            pos += 4
            if pos + ext_len > end:
                return "invalid", None
            ext = body[pos:pos + ext_len]
            if ext_type == 0x0000:  # server_name
                return _parse_server_name(ext)
            pos += ext_len
        if pos != end:
            return "invalid", None
        return "no_sni", None
    except (IndexError, struct.error):
        return "invalid", None


def _parse_server_name(ext):
    try:
        if len(ext) < 2:
            return "no_sni", None
        pos = 2  # server_name_list length
        while pos + 3 <= len(ext):
            name_type = ext[pos]
            name_len = struct.unpack(">H", ext[pos + 1:pos + 3])[0]
            pos += 3
            name = ext[pos:pos + name_len]
            if name_type == 0 and name:
                # Keep the wire (punycode) form so SNI and HTTP Host
                # compare identically against the panel domain.
                decoded = name.decode("ascii", "replace")
                return "ok", decoded.rstrip(".").lower()
            pos += name_len
        return "no_sni", None
    except (IndexError, struct.error, UnicodeError):
        return "invalid", None


def parse_http_host(data):
    """Return (status, host): ok/incomplete/invalid/no_host."""
    head_end = data.find(b"\r\n\r\n")
    if head_end < 0:
        if len(data) >= MAX_PEEK:
            return "invalid", None
        # A request line alone may already prove it is not HTTP.
        first = data.split(b"\r\n", 1)[0]
        if b"\r\n" in data and b" HTTP/" not in first:
            return "invalid", None
        return "incomplete", None
    head = data[:head_end].decode("iso-8859-1", "replace")
    lines = head.split("\r\n")
    if not lines or " HTTP/" not in lines[0]:
        return "invalid", None
    hosts = []
    for line in lines[1:]:
        if line.lower().startswith("host:"):
            hosts.append(line[5:].strip().lower())
    if len(hosts) > 1:
        return "invalid", None  # duplicate Host: routing confusion
    if not hosts:
        return "no_host", None
    host = hosts[0]
    if host.startswith("["):  # [::1]:8080
        end = host.find("]")
        if end < 0:
            return "invalid", None
        rest = host[end + 1:]
        if rest and not (rest.startswith(":") and rest[1:].isdigit()):
            return "invalid", None
        host = host[1:end]
    elif ":" in host:
        name_part, _, port_part = host.rpartition(":")
        if not port_part.isdigit() or ":" in name_part:
            return "invalid", None
        host = name_part
    if not host or any(c in host for c in " /\\@#?"):
        return "invalid", None
    # Absolute-form target must agree with Host.
    target = lines[0].split(" ")[1] if len(lines[0].split(" ")) > 1 else ""
    if target.lower().startswith(("http://", "https://")):
        authority = target.split("://", 1)[1].split("/", 1)[0].lower()
        authority = authority.rpartition("@")[2]
        if authority.split(":", 1)[0].rstrip(".") != host.rstrip("."):
            return "invalid", None
    return ("ok", host.rstrip(".")) if host else ("no_host", None)


def proxy_protocol_line(client_addr, local_addr):
    """PROXY protocol v1 line so Caddy learns the real client IP."""
    src_ip, src_port = client_addr[0], client_addr[1]
    dst_ip, dst_port = local_addr[0], local_addr[1]
    for mapped in ("::ffff:",):
        if src_ip.lower().startswith(mapped):
            src_ip = src_ip[len(mapped):]
        if dst_ip.lower().startswith(mapped):
            dst_ip = dst_ip[len(mapped):]
    family = "TCP6" if ":" in src_ip else "TCP4"
    return f"PROXY {family} {src_ip} {dst_ip} {src_port} {dst_port}\r\n".encode()


# --------------------------------------------------------------------------
# Relay
# --------------------------------------------------------------------------
def relay(client, origin, initial=b"", idle_timeout=RELAY_IDLE_TIMEOUT,
          quota_check=None, info=None, quota_remaining=None,
          on_bytes=None):
    """Bidirectional byte relay. Returns (bytes_up, bytes_down).

    Fully non-blocking with per-direction buffers (selectors/epoll):
    a stalled receiver can never pin the thread, defeat the idle
    timeout, or block quota checks. Quota truncation applies to the
    initial chunk too. on_bytes(n) is called for every forwarded byte
    chunk (in-flight quota accounting); caller releases at the end.
    """
    bytes_up = 0
    bytes_down = 0

    def quota_cut():
        if info is not None:
            info["quota_cut"] = True

    # Initial chunk counts against quota like any other.
    if initial and quota_remaining is not None:
        remaining = quota_remaining(0, 0)
        if remaining is not None:
            if remaining <= 0:
                quota_cut()
                return 0, 0
            if len(initial) > remaining:
                initial = initial[:remaining]
                # Forward the allowed part, then cut.
                try:
                    origin.settimeout(10)
                    origin.sendall(initial)
                except OSError:
                    return 0, 0
                if on_bytes:
                    on_bytes(len(initial))
                quota_cut()
                return len(initial), 0
    if quota_check is not None and not quota_check(len(initial), 0):
        quota_cut()
        return 0, 0

    if initial:
        bytes_up = len(initial)
        if on_bytes:
            on_bytes(len(initial))
    buffers = {client: bytearray(), origin: bytearray()}  # dst -> pending
    peer = {client: origin, origin: client}
    reading = {client: True, origin: True}
    if initial:
        buffers[origin] += initial
    client.setblocking(False)
    origin.setblocking(False)
    selector = selectors.DefaultSelector()
    last_activity = time.monotonic()
    last_quota_check = time.monotonic()

    def register(sock):
        events = 0
        if reading[sock] and len(buffers[peer[sock]]) < 262144:
            events |= selectors.EVENT_READ
        if buffers[sock]:
            events |= selectors.EVENT_WRITE
        try:
            selector.unregister(sock)
        except Exception:
            pass
        if events:
            try:
                selector.register(sock, events)
            except (OSError, ValueError):
                pass

    register(client)
    register(origin)
    try:
        while True:
            now = time.monotonic()
            if now - last_activity >= idle_timeout:
                break
            if quota_check is not None and now - last_quota_check >= 0.5:
                last_quota_check = now
                if not quota_check(bytes_up, bytes_down):
                    quota_cut()
                    break
            if not any(buffers.values()) and not any(reading.values()):
                break
            timeout = min(0.5, idle_timeout - (now - last_activity))
            try:
                events = selector.select(max(0.01, timeout))
            except (OSError, ValueError):
                break
            for key, mask in events:
                src = key.fileobj
                dst = peer[src]
                if mask & selectors.EVENT_READ and reading[src]:
                    try:
                        chunk = src.recv(65536)
                    except (BlockingIOError, InterruptedError):
                        chunk = None
                    except OSError:
                        chunk = b""
                    if chunk == b"":
                        reading[src] = False
                        if not buffers[dst]:
                            try:
                                dst.shutdown(socket.SHUT_WR)
                            except OSError:
                                pass
                    elif chunk:
                        last_activity = time.monotonic()
                        truncated = False
                        if quota_remaining is not None:
                            remaining = quota_remaining(bytes_up, bytes_down)
                            if remaining is not None:
                                if remaining <= 0:
                                    quota_cut()
                                    return bytes_up, bytes_down
                                if len(chunk) > remaining:
                                    chunk = chunk[:remaining]
                                    truncated = True
                        projected_up = bytes_up + \
                            (len(chunk) if src is client else 0)
                        projected_down = bytes_down + \
                            (len(chunk) if src is not client else 0)
                        if quota_check is not None and not truncated and \
                                not quota_check(projected_up, projected_down):
                            quota_cut()
                            return bytes_up, bytes_down
                        buffers[dst] += chunk
                        bytes_up, bytes_down = projected_up, projected_down
                        if on_bytes:
                            on_bytes(len(chunk))
                        if truncated:
                            # Flush what we accepted, then cut.
                            deadline = time.monotonic() + 5
                            while buffers[dst] and \
                                    time.monotonic() < deadline:
                                try:
                                    sent = dst.send(buffers[dst])
                                    del buffers[dst][:sent]
                                except (BlockingIOError, InterruptedError):
                                    time.sleep(0.01)
                                except OSError:
                                    break
                            quota_cut()
                            return bytes_up, bytes_down
                if mask & selectors.EVENT_WRITE and buffers[src]:
                    try:
                        sent = src.send(buffers[src])
                        del buffers[src][:sent]
                        if sent:
                            last_activity = time.monotonic()
                    except (BlockingIOError, InterruptedError):
                        pass
                    except OSError:
                        return bytes_up, bytes_down
                    if not buffers[src] and not reading[peer[src]]:
                        try:
                            src.shutdown(socket.SHUT_WR)
                        except OSError:
                            pass
                register(client)
                register(origin)
    finally:
        selector.close()
    return bytes_up, bytes_down


class SNIProxy:
    """TCP 80/443 front door: panel -> Caddy, smart domains -> origin."""

    def __init__(self, db, resolver=None, panel_domain=None,
                 caddy_host=None, caddy_https_port=443, caddy_http_port=80,
                 host="0.0.0.0", https_port=443, http_port=80,
                 origin_https_port=443, origin_http_port=80,
                 origin_resolver=None, max_concurrent=512):
        self.db = db
        self.resolver = resolver
        self.smart = resolver.smart if resolver is not None else SmartDNS(db)
        raw_domain = (panel_domain
                      or os.environ.get("GIKSDNS_PANEL_DOMAIN")
                      or os.environ.get("PANEL_DOMAIN")
                      or "").strip().lower().rstrip(".")
        try:
            self.panel_domain = raw_domain.encode("idna").decode("ascii") \
                if raw_domain else ""
        except (UnicodeError, ValueError):
            self.panel_domain = raw_domain
        self.caddy_host = caddy_host or os.environ.get("GIKSDNS_CADDY_HOST", "caddy")
        self.caddy_https_port = caddy_https_port
        self.caddy_http_port = caddy_http_port
        self.host = host
        self.https_port = https_port
        self.http_port = http_port
        self.origin_https_port = origin_https_port
        self.origin_http_port = origin_http_port
        self.origin_resolver = origin_resolver  # callable(domain)->ip|None
        self._semaphore = threading.BoundedSemaphore(max_concurrent)
        self._stop = threading.Event()
        self._sockets = []
        self._origin_cache = {}  # domain -> (expiry, ip)
        self._origin_lock = threading.Lock()
        self._active = set()
        self._active_lock = threading.Lock()
        self.running = {"https": False, "http": False}

    # -- lifecycle -------------------------------------------------------------
    def start(self):
        self._stop.clear()
        for kind, port, handler in (
                ("https", self.https_port, self._handle_https),
                ("http", self.http_port, self._handle_http)):
            try:
                family = socket.AF_INET6 if ":" in self.host else socket.AF_INET
                sock = socket.socket(family, socket.SOCK_STREAM)
                sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
                sock.bind((self.host, port))
                sock.listen(256)
                sock.settimeout(0.5)
            except OSError as err:
                # Never crash panel/DNS because 80/443 are taken (local dev).
                print(f"[GiksDNS] SNI proxy {kind} port {port} not started: {err}")
                continue
            if kind == "https":
                self.https_port = sock.getsockname()[1]
            else:
                self.http_port = sock.getsockname()[1]
            self._sockets.append(sock)
            self.running[kind] = True
            print(f"[GiksDNS] SNI proxy listening on {self.host}:"
                  f"{sock.getsockname()[1]} ({kind})")
            threading.Thread(target=self._accept_loop, args=(sock, handler),
                             daemon=True, name=f"sni-{kind}").start()
        return self

    def stop(self):
        self._stop.set()
        with self._active_lock:
            active = list(self._active)
        for conn in active:
            try:
                conn.shutdown(socket.SHUT_RDWR)
            except OSError:
                pass
            try:
                conn.close()
            except OSError:
                pass
        for sock in self._sockets:
            try:
                sock.close()
            except OSError:
                pass
        self._sockets = []
        self.running = {"https": False, "http": False}

    def _accept_loop(self, sock, handler):
        while not self._stop.is_set():
            try:
                conn, addr = sock.accept()
            except socket.timeout:
                continue
            except OSError:
                break
            if not self._semaphore.acquire(blocking=False):
                conn.close()
                continue
            try:
                threading.Thread(target=self._guarded,
                                 args=(handler, conn, addr),
                                 daemon=True).start()
            except RuntimeError:
                self._semaphore.release()
                conn.close()

    def _guarded(self, handler, conn, addr):
        with self._active_lock:
            self._active.add(conn)
        try:
            handler(conn, addr)
        except Exception:
            pass  # a bad connection must never take the proxy down
        finally:
            with self._active_lock:
                self._active.discard(conn)
            self._semaphore.release()
            try:
                conn.close()
            except OSError:
                pass

    # -- origin resolution -------------------------------------------------------
    def resolve_origin(self, domain):
        """Real A record via upstream DNS (never our own smart answer)."""
        if self.origin_resolver is not None:
            return self.origin_resolver(domain)
        with self._origin_lock:
            cached = self._origin_cache.get(domain)
            if cached and cached[0] > time.time():
                return cached[1]
        ip = None
        if self.resolver is not None:
            packet = dns_wire.build_query_packet(
                domain, "A", txid=secrets.randbelow(65536))
            upstreams = (self.db.get_setting("upstreams", "1.1.1.1")
                         or "1.1.1.1").split(",")
            from .dns_wire import parse_query
            response = self.resolver.forward(
                packet, upstreams, query=parse_query(packet))
            if response:
                try:
                    _rcode, _an, _ttl, answers = dns_wire.parse_response_meta(response)
                    for answer in answers:
                        if answer["type"] == "A":
                            ip = answer["content"]
                            break
                except dns_wire.DNSFormatError:
                    ip = None
        if ip:
            try:
                addr = ipaddress.ip_address(ip)
            except ValueError:
                addr = None
            # Never relay into loopback/private/link-local space or
            # back into ourselves (SSRF / loop guard).
            if addr is None or not addr.is_global \
                    or ip == self.smart.public_ip():
                ip = None
        with self._origin_lock:
            if len(self._origin_cache) > 5000:
                self._origin_cache.clear()
            self._origin_cache[domain] = (
                time.time() + (60 if ip else 5), ip)
        return ip

    # -- logging -------------------------------------------------------------------
    def _log(self, client_ip, domain, bytes_up, bytes_down, started, result):
        try:
            self.db.execute(
                "INSERT INTO sni_log(ts,client_ip,domain,bytes_up,bytes_down,"
                "duration_ms,result) VALUES(?,?,?,?,?,?,?)",
                (time.time(), client_ip, domain, bytes_up, bytes_down,
                 round((time.monotonic() - started) * 1000, 2), result))
        except Exception:
            pass  # logging must never break relaying

    # -- connection handling ---------------------------------------------------------
    def _peek(self, conn, parser):
        """Read until parser decides or limits hit. Returns (status, name, buf)."""
        deadline = time.monotonic() + 10
        buf = b""
        while len(buf) < MAX_PEEK:
            status, name = parser(buf) if buf else ("incomplete", None)
            if status != "incomplete":
                return status, name, buf
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                return "invalid", None, buf
            try:
                conn.settimeout(remaining)
                chunk = conn.recv(16384)
            except OSError:
                return "invalid", None, buf
            if not chunk:
                return "invalid", None, buf
            buf += chunk
        status, name = parser(buf)
        return status, name, buf

    def _forward_to_caddy(self, conn, addr, buf, port):
        try:
            upstream = socket.create_connection((self.caddy_host, port), timeout=10)
        except OSError:
            return
        try:
            header = proxy_protocol_line(addr, conn.getsockname())
            relay(conn, upstream, header + buf)
        except OSError:
            pass
        finally:
            upstream.close()

    def _relay_to_origin(self, conn, addr, buf, domain, port):
        started = time.monotonic()
        origin_ip = self.resolve_origin(domain)
        if not origin_ip:
            self._log(addr[0], domain, 0, 0, started, "no_origin")
            return
        try:
            upstream = socket.create_connection((origin_ip, port), timeout=10)
        except OSError:
            self._log(addr[0], domain, 0, 0, started, "connect_failed")
            return
        info = {}
        quota = self.smart.quota_for_client(addr[0])
        subscriber_id = quota.get("subscriber_id") if quota else None
        inflight = [0]

        def on_bytes(n):
            inflight[0] += n
            self.smart.quota_add_inflight(subscriber_id, n)

        bytes_up = bytes_down = 0
        try:
            bytes_up, bytes_down = relay(
                conn, upstream, buf,
                quota_check=lambda up, down: not
                self.smart.quota_exceeded_for_client(addr[0]),
                quota_remaining=lambda up, down:
                self.smart.quota_remaining_for_client(addr[0]),
                info=info, on_bytes=on_bytes)
            result = "quota_exceeded" if info.get("quota_cut") else "relayed"
            self._log(addr[0], domain, bytes_up, bytes_down, started, result)
        except OSError:
            self._log(addr[0], domain, bytes_up, bytes_down, started,
                      "relay_error")
        finally:
            if inflight[0]:
                self.smart.quota_add_inflight(subscriber_id, -inflight[0])
            upstream.close()
            # Usage just changed: drop the cached quota and re-evaluate
            # so 80%/100% alerts fire right after the crossing relay.
            self.smart.invalidate_quota(addr[0])
            self.smart.quota_for_client(addr[0])

    def _smart_allowed(self, client_ip, domain):
        return (self.smart.sni_proxy_enabled()
                and self.smart.smartdns_enabled()
                and self.smart.is_authorized_client(client_ip)
                and self.smart.is_smart_domain(domain))

    def _quota_blocked(self, client_ip, domain):
        """Smart-eligible but over traffic quota (v0.6.0)."""
        return (self._smart_allowed(client_ip, domain)
                and self.smart.quota_exceeded_for_client(client_ip))

    def _handle_https(self, conn, addr):
        status, sni, buf = self._peek(conn, parse_client_hello_sni)
        if status == "invalid":
            return
        if status == "no_sni" or not sni or sni == self.panel_domain:
            self._forward_to_caddy(conn, addr, buf, self.caddy_https_port)
            return
        if self._quota_blocked(addr[0], sni):
            self._log(addr[0], sni, 0, 0, time.monotonic(), "quota_exceeded")
            return
        if self._smart_allowed(addr[0], sni):
            self._relay_to_origin(conn, addr, buf, sni, self.origin_https_port)
            return
        self._log(addr[0], sni, 0, 0, time.monotonic(), "refused")

    def _handle_http(self, conn, addr):
        status, host, buf = self._peek(conn, parse_http_host)
        if status == "invalid":
            return
        if status == "no_host" or not host or host == self.panel_domain:
            # Includes ACME HTTP-01 for the panel domain.
            self._forward_to_caddy(conn, addr, buf, self.caddy_http_port)
            return
        if self._quota_blocked(addr[0], host):
            self._log(addr[0], host, 0, 0, time.monotonic(),
                      "quota_exceeded")
            try:
                conn.sendall(b"HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\n"
                             b"Connection: close\r\n\r\n")
            except OSError:
                pass
            return
        if self._smart_allowed(addr[0], host):
            self._relay_to_origin(conn, addr, buf, host, self.origin_http_port)
            return
        self._log(addr[0], host, 0, 0, time.monotonic(), "refused")
        try:
            conn.sendall(b"HTTP/1.1 403 Forbidden\r\nContent-Length: 0\r\n"
                         b"Connection: close\r\n\r\n")
        except OSError:
            pass


def start_from_env(db, resolver):
    """Start the SNI proxy unless GIKSDNS_SNI_ENABLED=0. Never raises."""
    if os.environ.get("GIKSDNS_SNI_ENABLED", "1") == "0":
        print("[GiksDNS] SNI proxy disabled (GIKSDNS_SNI_ENABLED=0)")
        return None
    try:
        proxy = SNIProxy(
            db, resolver=resolver,
            https_port=int(os.environ.get("GIKSDNS_HTTPS_PORT", "443")),
            http_port=int(os.environ.get("GIKSDNS_HTTP_PROXY_PORT", "80")))
        return proxy.start()
    except Exception as err:  # bind errors are handled inside start()
        print(f"[GiksDNS] SNI proxy not started: {err}")
        return None
