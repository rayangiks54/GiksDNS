# GiksDNS — single-container image (panel HTTP + authoritative/resolver DNS).
# Standard library only: no pip installs needed.
FROM python:3.12-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    GIKSDNS_DB=/data/giksdns.db \
    GIKSDNS_HTTP_HOST=0.0.0.0 \
    GIKSDNS_HTTP_PORT=8080 \
    GIKSDNS_DNS_HOST=0.0.0.0 \
    GIKSDNS_DNS_PORT=53

WORKDIR /app

COPY app/ ./app/
COPY static/ ./static/
COPY VERSION ./VERSION

# Run as non-root. Binding port 53 works inside Docker because containers
# default to net.ipv4.ip_unprivileged_port_start=0.
RUN useradd --system --no-create-home --uid 10001 giksdns \
    && mkdir -p /data \
    && chown -R giksdns:giksdns /app /data

USER giksdns

VOLUME ["/data"]

# 53/udp + 53/tcp: DNS, 853: DoT, 80/443: SNI relay, 8080: panel/API
# (internal only in compose; put Caddy in front for HTTPS).
EXPOSE 53/udp 53/tcp 853/tcp 80/tcp 443/tcp 8080/tcp

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD python -c "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:8080/api/v1/health', timeout=4).status == 200 else 1)"

CMD ["python", "-u", "-m", "app.main"]
