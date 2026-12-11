"""Local-only server. No installation or third-party dependencies."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
import os
os.chdir(Path(__file__).resolve().parent)
print('SS14 Browser Station: http://127.0.0.1:8140')
ThreadingHTTPServer(('127.0.0.1',8140),SimpleHTTPRequestHandler).serve_forever()
