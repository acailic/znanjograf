"""The local server of ``zg serve``: what the browser tests need from it when they run in parallel."""

import tempfile
import threading
import time
import unittest
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from http.server import BaseHTTPRequestHandler
from pathlib import Path
from unittest import mock

from zg import build


class ServeTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        (self.root / "_site").mkdir()
        (self.root / "_site" / "index.html").write_text("<!doctype html><title>ok</title>", encoding="utf-8")
        quiet = mock.patch.object(BaseHTTPRequestHandler, "log_message", lambda *args: None)
        quiet.start()
        self.addCleanup(quiet.stop)

    def start(self, server):
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        return f"http://127.0.0.1:{server.server_address[1]}/"

    def test_backlog_holds_several_browsers_at_once(self):
        # Each browser opens about six connections; the default backlog of five overflows, and
        # macOS answers an overflowed backlog with a reset instead of a retry.
        server = build.make_server(self.root, 0)
        self.addCleanup(server.server_close)
        self.assertGreaterEqual(server.request_queue_size, 64)

    def test_one_rebuild_at_a_time(self):
        built = []

        def slow_build(root, out):
            # Every request that arrives while this runs still finds the site stale.
            time.sleep(0.2)
            built.append(root)

        with mock.patch.object(build, "_stale", side_effect=lambda root, out: not built), \
                mock.patch.object(build, "build_site", side_effect=slow_build):
            base = self.start(build.make_server(self.root, 0))
            with ThreadPoolExecutor(max_workers=8) as pool:
                codes = list(pool.map(lambda _: urllib.request.urlopen(base, timeout=10).status, range(8)))
        self.assertEqual(codes, [200] * 8)
        self.assertEqual(len(built), 1, "requests that find the site stale must not rebuild side by side")


if __name__ == "__main__":
    unittest.main()
