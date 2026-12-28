"""Optional loopback preview. Read the latest standalone build on every request."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


page = Path(__file__).resolve().parent.parent / "ImmuneSimulator.html"


class Preview(BaseHTTPRequestHandler):
    def serve(self, body):
        if self.path.partition("?")[0] not in ("/", "/index.html", "/ImmuneSimulator.html", "/Lumen.html") or page.is_symlink():
            self.send_error(404)
            return
        try:
            data = page.read_bytes()
        except OSError:
            self.send_error(503)
            return
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        if body:
            self.wfile.write(data)

    def do_HEAD(self):
        self.serve(False)

    def do_GET(self):
        self.serve(True)

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    with ThreadingHTTPServer(("127.0.0.1", 8975), Preview) as server:
        server.serve_forever()
