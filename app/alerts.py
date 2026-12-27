"""Alert webhook delivery (v0.4.0).

Fire-and-forget JSON POSTs to the admin-configured alert_webhook_url
(game-server failover, blocklist refresh failure, manual test).
Delivery runs on a daemon thread and never blocks or breaks the main
flow; failures are reported to the caller only for the synchronous
test path.
"""
import json
import threading
import time
import urllib.error
import urllib.parse
import urllib.request

_alert_slots = threading.BoundedSemaphore(8)


def validate_webhook_url(url):
    """Return cleaned URL or raise ValueError. Empty string is allowed
    (alerts disabled)."""
    url = (url or "").strip()
    if not url:
        return ""
    if not url.startswith(("http://", "https://")) or len(url) > 2048:
        raise ValueError("alert_webhook_url must be an http(s) URL")
    if any(ord(c) < 32 or ord(c) == 127 or c == " " for c in url):
        raise ValueError("alert_webhook_url must be an http(s) URL")
    try:
        parsed = urllib.parse.urlparse(url)
        _port = parsed.port  # raises on a malformed port
    except ValueError:
        raise ValueError("alert_webhook_url must be an http(s) URL")
    if not parsed.hostname:
        raise ValueError("alert_webhook_url must be an http(s) URL")
    return url


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    """Never follow webhook redirects (a 302 to an internal address
    would turn the alert sender into an SSRF client)."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def post_webhook(url, payload, timeout=5):
    """Synchronous POST. Returns {"ok", "status", "error"}; never raises."""
    try:
        request = urllib.request.Request(
            url, data=json.dumps(payload).encode(),
            headers={"Content-Type": "application/json",
                     "User-Agent": "GiksDNS/0.6 alerts"},
            method="POST")
        opener = urllib.request.build_opener(_NoRedirect)
        with opener.open(request, timeout=timeout) as resp:
            status = resp.status
        return {"ok": 200 <= status < 300, "status": status, "error": None}
    except urllib.error.HTTPError as err:
        return {"ok": False, "status": err.code, "error": f"HTTP {err.code}"}
    except Exception as err:  # DNS/connect/TLS/timeout: report, never raise
        return {"ok": False, "status": None, "error": str(err)}


def record_event(db, kind, title, detail=None):
    """Store an event in the in-panel alert center (v0.7.0).

    Returns the new alert id or None; never raises. Keeps at most the
    newest 1000 rows so a flapping upstream cannot grow the DB forever.
    """
    try:
        if detail is None:
            detail_text = ""
        elif isinstance(detail, str):
            detail_text = detail
        else:
            detail_text = json.dumps(detail, ensure_ascii=False, default=str)
        alert_id = db.execute(
            "INSERT INTO alerts(ts,kind,title,detail,read) VALUES(?,?,?,?,0)",
            (time.time(), str(kind)[:64], str(title)[:500],
             detail_text[:2000]))
        db.execute(
            "DELETE FROM alerts WHERE id NOT IN"
            " (SELECT id FROM alerts ORDER BY id DESC LIMIT 1000)")
        return alert_id
    except Exception:
        return None


def send_alert(db, event, text, extra=None, url=None):
    """Record the event in the alert center and queue the webhook.

    Returns True if a webhook delivery was queued; False when no
    webhook URL is configured (the event is still recorded, v0.7.0).
    The payload is {"text", "event", "ts", ...extra} so Slack/Discord
    -style receivers and generic JSON webhooks both understand it.
    """
    record_event(db, event, text, extra)
    try:
        target = url if url is not None else db.get_setting(
            "alert_webhook_url", "")
        target = validate_webhook_url(target)
    except Exception:
        return False
    if not target:
        return False
    payload = {"text": text, "event": event, "ts": time.time()}
    if extra:
        payload.update(extra)
    if not _alert_slots.acquire(blocking=False):
        return False

    def deliver():
        try:
            post_webhook(target, payload)
        finally:
            _alert_slots.release()

    try:
        threading.Thread(target=deliver, daemon=True,
                         name="alert-webhook").start()
    except RuntimeError:
        _alert_slots.release()
        return False
    return True
