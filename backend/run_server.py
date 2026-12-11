import os
import sys

backend_dir = os.path.dirname(os.path.abspath(__file__))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

import uvicorn

if __name__ == "__main__":
    host = os.environ.get("HOST", "127.0.0.1")
    port = int(os.environ.get("PORT", "8000"))
    print(f"Starting SHERLOCK AI Unified Production Server on http://{host}:{port} ...")
    uvicorn.run("app.main:app", host=host, port=port, reload=False, app_dir=backend_dir)
