import http.client
import json
import tempfile
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import server

TS = bytes([0x47]) + b"x" * 187
PLAYLIST = """#EXTM3U
#EXTINF:-1 tvg-logo="http://logo.test/a.png" group-title="أخبار, عامة",قناة أولى
/user/secretpass/1
#EXTINF:-1 group-title="Sport",Sport Two
/user/secretpass/2
#EXTINF:-1 group-title="Films",Film
/movie/user/secretpass/3.mp4
"""


class Provider(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def do_GET(self):
        p = self.path
        status, ctype, body = 200, "video/mp2t", TS * 10
        if p == "/list":
            body = PLAYLIST.encode()
        elif p == "/empty":
            body = b"hello"
        elif p == "/user/secretpass/2":
            status = 403
        elif p.endswith(".m3u8"):
            body = b'#EXTM3U\n#EXT-X-KEY:METHOD=AES-128,URI="k.bin"\n#EXTINF:5,\nseg1.ts\n'
        elif p.endswith("k.bin"):
            ctype, body = "text/html", b"<script>1</script>"
        elif p.endswith(".mp4") and self.headers.get("Range") == "bytes=0-3":
            status, body = 206, b"abcd"
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


class PlayerTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.lib = server.Library(tmp.name)
        self.tmp = tmp.name
        self.app = self.start(server.make_server("127.0.0.1", 0, self.lib))
        self.provider = "http://127.0.0.1:%d" % self.start(ThreadingHTTPServer(("127.0.0.1", 0), Provider))

    def start(self, srv):
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        self.addCleanup(srv.server_close)
        self.addCleanup(srv.shutdown)
        return srv.server_address[1]

    def req(self, path, body=None, auth=True, headers=None):
        c = http.client.HTTPConnection("127.0.0.1", self.app, timeout=10)
        self.addCleanup(c.close)
        h = dict(headers or {})
        if auth:
            h["Cookie"] = "iptv_key=" + self.lib.config["key"]
        if body is not None:
            h.setdefault("Content-Type", "application/json")
        c.request("GET" if body is None else "POST", path, None if body is None else json.dumps(body), h)
        r = c.getresponse()
        return r, r.read()

    def channels(self, query=""):
        return json.loads(self.req("/api/channels" + query)[1])

    def add(self):
        self.assertEqual(self.req("/api/source", {"url": self.provider + "/list"})[0].status, 200)
        return self.channels()["items"]

    def test_needs_key(self):
        for path in ("/", "/api/state", "/api/channels", "/?key=wrong"):
            self.assertEqual(self.req(path, auth=False)[0].status, 403)
        self.assertEqual(self.req("/api/clear", {}, auth=False)[0].status, 403)
        r, _ = self.req("/?key=" + self.lib.config["key"], auth=False)
        self.assertEqual(r.status, 302)
        self.assertIn("HttpOnly", r.headers["Set-Cookie"])

    def test_post_must_be_json(self):
        self.assertEqual(self.req("/api/clear", {}, headers={"Content-Type": "text/plain"})[0].status, 415)

    def test_playlist_hides_credentials(self):
        items = self.add()
        self.assertEqual([c["name"] for c in items], ["قناة أولى", "Sport Two", "Film"])
        self.assertEqual(items[0]["group"], "أخبار, عامة")
        self.assertEqual([c["kind"] for c in items], ["ts", "ts", "file"])
        for path in ("/api/channels", "/api/state"):
            self.assertNotIn(b"secretpass", self.req(path)[1])

    def test_search_and_favorites_persist(self):
        cid = self.add()[1]["id"]
        self.assertEqual(self.channels("?q=two+SPORT")["total"], 1)
        self.assertEqual(self.channels("?group=Films")["total"], 1)
        self.req("/api/favorite", {"id": cid, "on": True})
        self.assertEqual(self.channels("?fav=1")["items"][0]["id"], cid)
        again = server.Library(self.tmp)
        self.assertEqual(again.search(fav=True)["total"], 1)

    def test_manual_channels(self):
        text = "One | %s/user/secretpass/1 | Sport\n\nTwo | http://x.test/2.m3u8" % self.provider
        self.assertEqual(self.req("/api/manual", {"text": text})[0].status, 200)
        items = self.channels()["items"]
        self.assertEqual([(c["name"], c["kind"]) for c in items], [("One", "ts"), ("Two", "hls")])
        self.assertEqual(items[0]["group"], "Sport")
        self.assertTrue(json.loads(self.req("/api/state")[1])["ready"])
        r, body = self.req("/api/manual", {"text": "One | http://x.test/1\nbroken"})
        self.assertEqual(r.status, 400)
        self.assertIn("2", json.loads(body)["error"])
        self.assertEqual(self.channels()["total"], 2)

    def test_home_shows_ten_with_favorites_first(self):
        self.req("/api/manual", {"text": "\n".join("C%d | http://x.test/%d" % (i, i) for i in range(15))})
        self.lib.favorite(self.channels()["items"][12]["id"], True)
        names = [c["name"] for c in self.channels("?home=1")["items"]]
        self.assertEqual((len(names), names[:2]), (10, ["C12", "C0"]))

    def test_bad_source_keeps_old_list(self):
        self.add()
        for url in (self.provider + "/empty", "file:///etc/passwd", "http://127.0.0.1:1/x"):
            r, body = self.req("/api/source", {"url": url})
            self.assertGreaterEqual(r.status, 400)
            self.assertIn("error", json.loads(body))
        self.assertEqual(self.channels()["total"], 3)

    def test_streams(self):
        a, b, film = self.add()
        self.assertEqual(self.req("/stream/" + a["id"])[1], TS * 10)
        r, body = self.req("/stream/" + b["id"])
        self.assertEqual(r.status, 502)
        self.assertIn("403", json.loads(body)["error"])
        r, body = self.req("/stream/" + film["id"], headers={"Range": "bytes=0-3"})
        self.assertEqual((r.status, body), (206, b"abcd"))

    def test_hls_links_are_signed(self):
        cid = self.add()[0]["id"]
        lines = self.req("/stream/%s?format=hls" % cid)[1].decode().splitlines()
        self.assertEqual(self.req(lines[3])[1], TS * 10)
        key = self.req(lines[1].split('"')[1])[0]
        self.assertEqual(key.headers["Content-Type"], "application/octet-stream")
        self.assertEqual(self.req("/relay?u=http%3A%2F%2F127.0.0.1%2F&s=bad")[0].status, 403)


if __name__ == "__main__":
    unittest.main()
