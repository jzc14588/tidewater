#!/usr/bin/env python3
"""本地静态服务器：站点根目录即本脚本所在目录。

相比 python -m http.server，这里额外下发 no-store 响应头，
避免浏览器把旧的 JS / 贴图缓存住，导致改完页面看起来“没生效”。
分别监听 IPv6 与 IPv4，localhost / 127.0.0.1 / ::1 都能访问。
"""
import http.server
import socketserver
import socket
import threading
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = 8080


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Pragma", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):
        # 静默访问日志，保持窗口干净
        pass


class V6Server(socketserver.ThreadingTCPServer):
    address_family = socket.AF_INET6
    allow_reuse_address = True
    daemon_threads = True


class V4Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


if __name__ == "__main__":
    v6 = V6Server(("::", PORT), Handler)
    try:
        v4 = V4Server(("0.0.0.0", PORT), Handler)
        threading.Thread(target=v4.serve_forever, daemon=True).start()
    except OSError:
        v4 = None
    print(f"Tidewater local server: http://localhost:{PORT}/  (root: {ROOT})")
    v6.serve_forever()
