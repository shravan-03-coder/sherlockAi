import os
import sys
import subprocess
import threading
import time
import re

workspace_dir = os.path.dirname(os.path.abspath(__file__))
backend_dir = os.path.join(workspace_dir, "backend")
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

import uvicorn

public_url_found = False

def start_tunnel():
    global public_url_found
    time.sleep(2)
    print("\nAttempting to create a live public tunnel link via Pinggy...", flush=True)
    try:
        cmd = [
            "ssh",
            "-p", "443",
            "-R0:localhost:8000",
            "-o", "StrictHostKeyChecking=no",
            "-o", "ServerAliveInterval=30",
            "a.pinggy.io"
        ]
        proc = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1)
        for line in proc.stdout:
            print(f"[TUNNEL] {line.strip()}", flush=True)
            match = re.search(r"(https://[a-zA-Z0-9\.\-]+\.(?:a\.pinggy\.link|free\.pinggy\.link))", line)
            if match:
                public_url_found = True
                url = match.group(1)
                print("=" * 60, flush=True)
                print(f"🚀 LIVE PUBLIC INTERNET LINK: {url}", flush=True)
                print("=" * 60, flush=True)
    except Exception as e:
        print(f"[TUNNEL] Pinggy tunnel notice: {e}", flush=True)

if __name__ == "__main__":
    print("=" * 60, flush=True)
    print("  SHERLOCK AI – Autonomous Enterprise Data Detective", flush=True)
    print("=" * 60, flush=True)
    print("  Local URL:  http://localhost:8000", flush=True)
    print("  API Docs:   http://localhost:8000/docs", flush=True)
    print("  Health:     http://localhost:8000/health", flush=True)
    print("  Admin:      admin@sherlock.ai / SherlockAdmin2026!", flush=True)
    print("=" * 60, flush=True)

    tunnel_thread = threading.Thread(target=start_tunnel, daemon=True)
    tunnel_thread.start()

    # Start FastAPI production server serving frontend SPA + API
    uvicorn.run("app.main:app", host="0.0.0.0", port=8000, reload=False, app_dir=backend_dir)
