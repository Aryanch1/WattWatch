"""WattWatch health endpoint (Vercel Python serverless function).

GET /api/health reports whether the live Gemini route is configured
(server-side GEMINI_API_KEY present) without revealing the key.
"""

import json
import os
from http.server import BaseHTTPRequestHandler


class handler(BaseHTTPRequestHandler):
    def do_GET(self):
        payload = {
            "ok": True,
            "service": "wattwatch",
            "backend": "python",
            "model": "gemini-3.5-flash-lite",
            "live": bool(os.environ.get("GEMINI_API_KEY", "").strip()),
        }
        data = json.dumps(payload).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)
