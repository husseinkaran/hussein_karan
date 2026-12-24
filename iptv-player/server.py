#!/usr/bin/env python3
"""Personal IPTV player: serves the web page and relays your own playlist's streams.

Needs only Python 3.8+. The playlist link stays in data/config.json on this machine;
the browser only ever sees channel ids.
"""
import argparse
import hashlib
import hmac
import json
import os
import re
import secrets
import socket
import threading
import urllib.error
import urllib.request
import webbrowser
from http.cookies import SimpleCookie, CookieError
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, quote, urljoin, urlsplit

HERE = os.path.dirname(os.path.abspath(__file__))
STATIC = {
    "/": ("index.html", "text/html; charset=utf-8"),
    "/themes.js": ("themes.js", "text/javascript; charset=utf-8"),
    "/hls.min.js": ("hls.min.js", "text/javascript; charset=utf-8"),
    "/font-ar.woff2": ("font-ar.woff2", "font/woff2"),
    "/font-la.woff2": ("font-la.woff2", "font/woff2"),
    "/mpegts.js": ("mpegts.js", "text/javascript; charset=utf-8"),
}
MAX_PLAYLIST = 400 * 1024 * 1024
MAX_MANIFEST = 5 * 1024 * 1024
CSP = ("default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
       "img-src 'self' http: https: data:; media-src 'self' blob:; worker-src 'self' blob:; "
       "frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
ATTR = re.compile(r'([\w-]+)="([^"]*)"')
XTREAM = re.compile(r"^/(?:live/)?([^/]+)/([^/]+)/(\d+)(?:\.ts)?$")


class AppError(Exception):
    """An error whose message is safe to show to the user."""

    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def is_http(url):
    try:
        parts = urlsplit(url)
        return parts.scheme in ("http", "https") and bool(parts.hostname)
    except ValueError:
        return False


def kind_of(url):
    path = urlsplit(url).path.lower()
    if path.endswith((".m3u8", ".m3u")):
        return "hls"
    if path.endswith((".mp4", ".mkv", ".avi", ".mov", ".m4v", ".webm", ".mp3", ".aac")):
        return "file"
    return "ts"


def hls_variant(url):
    """Xtream servers offer every live channel as HLS too, which iPhones need."""
    parts = urlsplit(url)
    m = XTREAM.match(parts.path)
    if not m:
        return None
    return parts._replace(path="/live/%s/%s/%s.m3u8" % m.groups()).geturl()


def split_extinf(line):
    """Return (attributes, title); commas inside quoted attributes are not separators."""
    quoted = False
    for i, ch in enumerate(line):
        if ch == '"':
            quoted = not quoted
        elif ch == "," and not quoted:
            return dict(ATTR.findall(line[:i])), line[i + 1:].strip()
    return dict(ATTR.findall(line)), ""


def parse_m3u(lines, base=""):
    channels, seen = [], {}
    attrs, title, group = None, "", ""
    for raw in lines:
        line = raw.strip().lstrip("\ufeff")
        if not line:
            continue
        if line.startswith("#EXTINF"):
            attrs, title = split_extinf(line)
            continue
        if line.startswith("#EXTGRP:"):
            group = line[8:].strip()
            continue
        if line.startswith("#"):
            continue
        # Without an #EXTINF line only a full link counts, so an HTML error page yields nothing.
        url = urljoin(base, line) if attrs is not None else line
        if is_http(url):
            attrs = attrs or {}
            name = title or attrs.get("tvg-name") or "قناة %d" % (len(channels) + 1)
            # No credentials in the id, so favourites survive a password change.
            key = hashlib.sha256(
                (name + "\0" + urlsplit(url).path.rsplit("/", 1)[-1]).encode("utf-8", "replace")
            ).hexdigest()[:16]
            seen[key] = seen.get(key, 0) + 1
            logo = attrs.get("tvg-logo", "")
            channels.append({
                "id": key if seen[key] == 1 else "%s-%d" % (key, seen[key]),
                "name": name,
                "group": attrs.get("group-title") or group or "بدون تصنيف",
                "logo": logo if is_http(logo) else "",
                "kind": kind_of(url),
                "url": url,
            })
        attrs, title, group = None, "", ""
    return channels


def parse_manual(text):
    """Accept pasted M3U text, or one channel per line: name | link | group | logo."""
    if "#EXTINF" in text:
        return parse_m3u(text.splitlines())
    lines = []
    for n, raw in enumerate(text.splitlines(), 1):
        if not raw.strip():
            continue
        name, url, group, logo = ([x.strip().replace('"', "'") for x in raw.split("|")] + [""] * 4)[:4]
        if not name or not is_http(url):
            raise AppError("السطر %d لازم يكون: الاسم | الرابط" % n)
        lines += ['#EXTINF:-1 group-title="%s" tvg-logo="%s",%s' % (group, logo, name), url]
    return parse_m3u(lines)


class Library:
    def __init__(self, data_dir, user_agent="IPTV-Player/1.0"):
        self.dir = data_dir
        self.user_agent = user_agent
        self.lock = threading.RLock()
        os.makedirs(data_dir, mode=0o700, exist_ok=True)
        self.config = self._read("config.json", {})
        self.config.setdefault("key", secrets.token_urlsafe(16))
        self.config.setdefault("source", "")
        self.config.setdefault("favorites", [])
        self.save()
        self._set(self._read("channels.json", []))

    def _read(self, name, default):
        try:
            with open(os.path.join(self.dir, name), encoding="utf-8") as f:
                return json.load(f)
        except FileNotFoundError:
            return default

    def _write(self, name, value):
        path = os.path.join(self.dir, name)
        fd = os.open(path + ".tmp", os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(value, f, ensure_ascii=False)
        os.replace(path + ".tmp", path)

    def save(self):
        self._write("config.json", self.config)

    def _set(self, channels):
        self.channels = channels
        self.by_id = {c["id"]: c for c in channels}
        groups = {}
        for c in channels:
            groups[c["group"]] = groups.get(c["group"], 0) + 1
        self.groups = [{"name": k, "count": v} for k, v in groups.items()]

    def open(self, url, headers=None, timeout=20):
        if not is_http(url):
            raise AppError("الرابط لازم يبدي بـ http أو https")
        req = urllib.request.Request(url, headers={"User-Agent": self.user_agent, **(headers or {})})
        try:
            return urllib.request.urlopen(req, timeout=timeout)
        except urllib.error.HTTPError as e:
            code = e.code
            e.close()
            if code in (401, 403):
                raise AppError("المزوّد رفض الطلب (%d). تأكد من الاشتراك وعدد الأجهزة المسموحة." % code, 502)
            raise AppError("سيرفر المزوّد رجّع خطأ %d" % code, 502)
        except (OSError, ValueError) as e:
            reason = "انتهت المهلة" if "timed out" in str(e) else "تعذّر الاتصال"
            raise AppError("%s بسيرفر المزوّد" % reason, 502)

    def load(self, source):
        with self.open(source, timeout=60) as r:
            def lines():
                total = 0
                for raw in r:
                    total += len(raw)
                    if total > MAX_PLAYLIST:
                        raise AppError("القائمة أكبر من الحد المسموح")
                    yield raw.decode("utf-8", "replace")
            try:
                channels = parse_m3u(lines(), r.geturl())
            except OSError:
                raise AppError("انقطع الاتصال قبل اكتمال تحميل القائمة", 502)
        if not channels:
            raise AppError("الرابط اشتغل بس ما بيه قنوات. تأكد انه رابط M3U.")
        self.replace(channels, source)

    def load_manual(self, text):
        channels = parse_manual(text)
        if not channels:
            raise AppError("اكتب قناة وحدة على الأقل")
        self.replace(channels, "")

    def replace(self, channels, source):
        with self.lock:
            self._write("channels.json", channels)
            self.config["source"] = source
            self.save()
            self._set(channels)

    def clear(self):
        with self.lock:
            self.config["source"] = ""
            self.config["favorites"] = []
            self.save()
            self._write("channels.json", [])
            self._set([])

    def favorite(self, cid, on):
        with self.lock:
            if cid not in self.by_id:
                raise AppError("القناة غير موجودة", 404)
            favs = [f for f in self.config["favorites"] if f != cid]
            self.config["favorites"] = favs + [cid] if on else favs
            self.save()

    def search(self, q="", group="", fav=False, offset=0, limit=100, home=False):
        words = q.casefold().split()
        with self.lock:
            favs = set(self.config["favorites"])
            hits = [c for c in self.channels
                    if (not group or c["group"] == group)
                    and (not fav or c["id"] in favs)
                    and all(w in c["name"].casefold() for w in words)]
        if home:  # favourites first, then the playlist's own order
            hits.sort(key=lambda c: c["id"] not in favs)
            hits = hits[:10]
        return {"total": len(hits), "items": [
            {**{k: c[k] for k in ("id", "name", "group", "logo", "kind")},
             "fav": c["id"] in favs, "hls": bool(hls_variant(c["url"]))}
            for c in hits[offset:offset + limit]]}

    # Segment links are signed, so the relay only fetches what a manifest listed.
    def sign(self, url):
        return hmac.new(self.config["key"].encode(), url.encode(), hashlib.sha256).hexdigest()

    def relay_link(self, url):
        return "/relay?u=%s&s=%s" % (quote(url, safe=""), self.sign(url))

    def rewrite_manifest(self, text, base):
        out = []
        for line in text.splitlines():
            s = line.strip()
            if s.startswith("#"):
                line = re.sub(r'URI="([^"]+)"', lambda m: 'URI="%s"' % (
                    self.relay_link(urljoin(base, m.group(1)))
                    if is_http(urljoin(base, m.group(1))) else m.group(1)), line)
            elif s:
                line = self.relay_link(urljoin(base, s))
            out.append(line)
        return "\n".join(out) + "\n"


class Handler(BaseHTTPRequestHandler):
    lib = None
    timeout = 60

    def log_message(self, *args):
        pass  # request lines can hold the access key

    def send(self, status, body, ctype="application/json; charset=utf-8", extra=None):
        if not isinstance(body, bytes):
            body = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Content-Security-Policy", CSP)
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def key_ok(self, value):
        return hmac.compare_digest(value.encode("utf-8", "replace"), self.lib.config["key"].encode())

    def authed(self):
        try:
            morsel = SimpleCookie(self.headers.get("Cookie", "")).get("iptv_key")
        except CookieError:
            return False
        return bool(morsel) and self.key_ok(morsel.value)

    def handle_request(self, action):
        self.started = False
        try:
            action()
        except AppError as e:
            if not self.started:
                self.send(e.status, {"error": str(e)})
        except (ConnectionError, socket.timeout):
            self.close_connection = True

    def do_GET(self):
        self.handle_request(self.get)

    def do_POST(self):
        self.handle_request(self.post)

    def get(self):
        parts = urlsplit(self.path)
        query = {k: v[0] for k, v in parse_qs(parts.query).items()}
        if parts.path == "/" and self.key_ok(query.get("key", "")):
            return self.send(302, b"", extra={
                "Location": "/",
                "Set-Cookie": "iptv_key=%s; Path=/; HttpOnly; SameSite=Lax; Max-Age=31536000" % self.lib.config["key"]})
        if not self.authed():
            return self.send(403, "افتح المشغّل من الرابط الكامل اللي يطلع بنافذة السيرفر.".encode(),
                             "text/plain; charset=utf-8")
        if parts.path in STATIC:
            name, ctype = STATIC[parts.path]
            with open(os.path.join(HERE, "static", name), "rb") as f:
                return self.send(200, f.read(), ctype)
        if parts.path == "/api/state":
            src = self.lib.config["source"]
            return self.send(200, {"ready": bool(self.lib.channels), "host": urlsplit(src).hostname if src else "",
                                   "count": len(self.lib.channels), "groups": self.lib.groups})
        if parts.path == "/api/channels":
            try:
                offset = max(0, int(query.get("offset", 0)))
            except ValueError:
                raise AppError("طلب غير صحيح")
            return self.send(200, self.lib.search(query.get("q", ""), query.get("group", ""),
                                                  query.get("fav") == "1", offset,
                                                  home=query.get("home") == "1"))
        if parts.path.startswith("/stream/"):
            channel = self.lib.by_id.get(parts.path[8:])
            if not channel:
                raise AppError("القناة غير موجودة", 404)
            url = channel["url"]
            if query.get("format") == "hls" and channel["kind"] != "hls":
                url = hls_variant(url)
                if not url:
                    raise AppError("هذه القناة ما متوفرة بصيغة HLS", 404)
            return self.relay(url)
        if parts.path == "/relay":
            url = query.get("u", "")
            if not hmac.compare_digest(query.get("s", "").encode(), self.lib.sign(url).encode()):
                raise AppError("رابط غير صالح", 403)
            return self.relay(url)
        raise AppError("غير موجود", 404)

    def post(self):
        if not self.authed():
            raise AppError("غير مصرّح", 403)
        # Other sites cannot send JSON here without a CORS preflight, which we never grant.
        if self.headers.get_content_type() != "application/json":
            raise AppError("طلب غير صحيح", 415)
        try:
            length = int(self.headers.get("Content-Length", 0))
            if not 0 <= length <= 500000:
                raise ValueError
            body = json.loads(self.rfile.read(length) or b"{}")
            if not isinstance(body, dict):
                raise ValueError
        except ValueError:
            raise AppError("طلب غير صحيح")
        if self.path == "/api/source":
            source = str(body.get("url") or self.lib.config["source"]).strip()
            if not source:
                raise AppError("حط رابط القائمة أول")
            self.lib.load(source)
        elif self.path == "/api/manual":
            self.lib.load_manual(str(body.get("text") or ""))
        elif self.path == "/api/clear":
            self.lib.clear()
        elif self.path == "/api/favorite":
            self.lib.favorite(str(body.get("id")), bool(body.get("on")))
        else:
            raise AppError("غير موجود", 404)
        self.send(200, {"ok": True})

    def relay(self, url):
        headers = {"Range": self.headers["Range"]} if self.headers.get("Range") else {}
        with self.lib.open(url, headers) as r:
            ctype = r.headers.get("Content-Type", "application/octet-stream")
            path = urlsplit(r.geturl()).path.lower()
            if "mpegurl" in ctype.lower() or path.endswith(".m3u8") or urlsplit(url).path.endswith(".m3u8"):
                raw = r.read(MAX_MANIFEST)
                if not raw.lstrip(b"\xef\xbb\xbf").startswith(b"#EXTM3U"):
                    raise AppError("المزوّد ما رجّع بث صالح لهذه القناة", 502)
                text = self.lib.rewrite_manifest(raw.decode("utf-8", "replace"), r.geturl())
                return self.send(200, text.encode(), "application/vnd.apple.mpegurl")
            # Never let a provider's HTML run as a page on our origin.
            if not re.match(r"(video|audio)/", ctype, re.I):
                ctype = "application/octet-stream"
            self.send_response(r.status)
            self.started = True
            self.send_header("Content-Type", ctype)
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Cache-Control", "no-store")
            for h in ("Content-Length", "Content-Range", "Accept-Ranges"):
                if r.headers.get(h):
                    self.send_header(h, r.headers[h])
            self.end_headers()
            # read1 passes live data on at once instead of waiting for a full buffer.
            while True:
                chunk = r.read1(65536)
                if not chunk:
                    break
                self.wfile.write(chunk)


class Server(ThreadingHTTPServer):
    daemon_threads = True


def make_server(host, port, lib):
    return Server((host, port), type("BoundHandler", (Handler,), {"lib": lib}))


def lan_ip():
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
        try:
            s.connect(("192.0.2.1", 9))  # UDP connect sends nothing; it only picks a route
            return s.getsockname()[0]
        except OSError:
            return "127.0.0.1"


def main():
    p = argparse.ArgumentParser(description="Personal IPTV player")
    p.add_argument("--port", type=int, default=8090)
    p.add_argument("--lan", action="store_true", help="also allow phones and TVs on your home network")
    p.add_argument("--no-browser", action="store_true")
    p.add_argument("--user-agent", default="IPTV-Player/1.0")
    a = p.parse_args()
    lib = Library(os.path.join(HERE, "data"), a.user_agent)
    server = make_server("0.0.0.0" if a.lan else "127.0.0.1", a.port, lib)
    link = "http://%s:%d/?key=" + lib.config["key"]
    local = link % ("127.0.0.1", a.port)
    print("Open on this computer:\n  " + local, flush=True)
    if a.lan:
        print("Open on your phone (same Wi-Fi):\n  " + link % (lan_ip(), a.port), flush=True)
    print("Keep these links private. Press Ctrl+C to stop.", flush=True)
    if not a.no_browser:
        webbrowser.open(local)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
