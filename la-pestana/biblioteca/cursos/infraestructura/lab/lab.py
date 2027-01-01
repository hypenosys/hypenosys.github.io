"""Laboratori educatiu: HTTP local i intencions deterministes, no executa accions."""
import argparse, json
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
VERSION = "0.1.0"
def intent(text):
    normalized = " ".join(text.casefold().split())
    action = {"mostra estat":"read_status", "mostra ajuda":"read_help"}.get(normalized)
    return {"version":VERSION, "intent":normalized, "action":action,
            "result":"allowed_read_only" if action else "denied_unknown",
            "executed":False}
def response(path, marker_path=Path("data/marker.txt")):
    if path == "/health":
        return 200, {"status":"ok","version":VERSION,"environment":"lab"}
    if path == "/marker":
        try:
            if marker_path.is_symlink() or marker_path.stat().st_size>256:
                return 409, {"error":"invalid_marker"}
            value=marker_path.read_text(encoding="utf-8").strip()
        except (OSError, UnicodeError):
            return 404, {"error":"marker_not_available"}
        return 200, {"marker":value}
    if path == "/":
        return 200, {"service":"La Pestaña lab","version":VERSION}
    return 404, {"error":"not_found"}
class Handler(BaseHTTPRequestHandler):
    marker_path=Path('data/marker.txt')
    def do_GET(self):
        status, body = response(self.path,self.marker_path)
        raw=json.dumps(body).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type","application/json; charset=utf-8")
        self.send_header("Content-Length",str(len(raw)))
        self.end_headers(); self.wfile.write(raw)
    def do_POST(self):
        self.send_error(405)
if __name__ == "__main__":
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--port",type=int,default=8088)
    p.add_argument("--container",action="store_true",help="només dins Compose amb port host local")
    p.add_argument("--intent")
    a=p.parse_args()
    if a.intent is not None:
        print(json.dumps(intent(a.intent),ensure_ascii=False))
    else:
        bind="0.0.0.0" if a.container else "127.0.0.1"
        Handler.marker_path=Path("/data/marker.txt") if a.container else Path("data/marker.txt")
        with ThreadingHTTPServer((bind,a.port),Handler) as server:
            print(f"Lab escolta a {bind}:{a.port}",flush=True)
            server.serve_forever()
