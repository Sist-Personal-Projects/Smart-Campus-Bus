# Installation

## Dashboard

1. Install Node.js 20.9 or newer with npm. Node.js 24 was available on the recovery machine.
2. In `dashboard/`, run `npm ci`. The dependency versions are recorded in `package-lock.json`.
3. Copy `.env.example` to `.env.local`. The application loads this file on startup. Restart it after configuration changes.
4. Run `npm run dev` and open http://localhost:3000. For a production-style local build, use `npm run build` followed by `npm start`. Next.js downloads Inter from Google Fonts when compiling the root layout. Maps fetch OpenStreetMap tiles in the browser.
5. Set a local `DEMO_ADMIN_PASSWORD` to access `/admin/login` as `admin`. Open the GPS or occupancy simulator from the admin navigation. The live hardware paths are reserved for `bus-01`.

For lab access from another device, bind the dev server with `npm run dev -- --hostname 0.0.0.0` and set `DASHBOARD_DEV_ORIGINS` to the dashboard hostnames used by those clients. Use a comma-separated list without schemes or ports.

| Server setting | Value to configure |
| --- | --- |
| `RASPBERRY_PI_OCCUPANCY_URL` | Full URL of the Pi occupancy service, historically port 5000 and path `/status` |
| `RASPBERRY_PI_GPS_URL` | Full URL of the Pi GPS service, historically port 5001 and path `/gps` |
| `RASPBERRY_PI_PANIC_URL` | Full URL of the Pi latch service, historically port 5002 and path `/panic` |

Leave these values blank for a Pi-free demo. The hardware endpoints use the existing offline/error handling.

## Desktop vision clients

Use Python 3.13, matching the recovered Windows environment, and a desktop with OpenCV GUI support. Run from the repository root in PowerShell.

```powershell
py -3.13 -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
$env:CAMERA_STREAM_URL = 'http://pi-host.example:8000/stream'
cd vision
..\.venv\Scripts\python yolo_tracking.py
```

Use the actual MJPEG URL in `CAMERA_STREAM_URL`. `yolo_tracking.py` previously used `/stream`. `yolo_counter.py`, `yolo_camera.py`, and `test_stream.py` previously used `/video`. Run the stream check with `..\.venv\Scripts\python test_stream.py` before starting an inference client. To stop the vision tool, use its OpenCV window controls or Ctrl+C.

The clients load `yolov8n.pt` by name. Place the model in the current working directory for an offline run, or allow Ultralytics to download the default weights. The original project included a local copy under `D:\busai`. The tracked Python requirements describe the desktop clients. The Pi OS and dependencies must be recovered separately.
