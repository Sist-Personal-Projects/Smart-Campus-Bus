# Smart Campus Bus Tracking & Occupancy Monitoring System

A campus shuttle prototype that combines live bus location, camera-based passenger counting, and a hardware panic signal. The Next.js dashboard provides passenger tracking and route views, fleet administration, alerts, and GPS and occupancy simulators.

| Directory | Contents |
| --- | --- |
| [dashboard/](dashboard/) | Next.js website, server API routes, Leaflet maps, fleet fixtures, and simulators |
| [vision/](vision/) | OpenCV MJPEG clients, YOLOv8 detection and line-crossing counters, and ByteTrack configuration |
| [raspberry-pi/](raspberry-pi/README.md) | Recovery checklist for the Raspberry Pi 3B deployment |
| [docs/](docs/) | [Installation](docs/installation.md), [system architecture](docs/architecture.md), and original design notes |
| [media/](media/README.md) | Inventory of recovered test imagery and demo footage status |

## Run the dashboard

Use Node.js 20.9 or newer. From the repository root, run the following in PowerShell.

```powershell
cd dashboard
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Open http://localhost:3000. Set `DEMO_ADMIN_PASSWORD` in `dashboard/.env.local` before starting the server to sign in as `admin` at `/admin/login` and use the fleet simulators. The application uses demo authentication and is intended for local development or a trusted lab network.

See the [installation guide](docs/installation.md) for the vision clients and hardware endpoint configuration. The dashboard can run while the Raspberry Pi is offline. Live hardware validation is pending recovery of the Pi services.
