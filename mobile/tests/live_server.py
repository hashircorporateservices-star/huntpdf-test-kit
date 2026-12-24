# python3 tests/live_server.py : serves the folder named in live-now.txt on port 8123, as huntpdf.com does, and writes what was asked to live-asked.txt
import http.server, os
class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(s, p): return os.path.join(open("live-now.txt").read().strip(), p.split("?")[0].lstrip("/"))
    def end_headers(s): s.send_header("Access-Control-Allow-Origin", "*"); super().end_headers()
    def log_message(s, f, *a): open("live-asked.txt", "a").write(f % a + "\n")
http.server.ThreadingHTTPServer(("127.0.0.1", 8123), H).serve_forever()
