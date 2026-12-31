from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        clean_path = self.path.split("?", 1)[0]
        if clean_path.startswith("/assets/fonts/"):
            self.send_header("Cache-Control", "public, max-age=31536000, immutable")
        elif clean_path == "/assets/david-okafor-cv-public.pdf":
            self.send_header("Cache-Control", "no-store")
        elif clean_path.startswith("/assets/"):
            self.send_header("Cache-Control", "public, max-age=3600")
        else:
            self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        target = ROOT / self.path.split("?", 1)[0].lstrip("/")
        if not target.is_file() and "." not in Path(self.path).name:
            self.path = "/index.html"
        return super().do_GET()


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 4174), Handler).serve_forever()
