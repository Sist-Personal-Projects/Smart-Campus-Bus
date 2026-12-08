# Raspberry Pi 3B recovery checklist

The Pi was unavailable when this repository was assembled. The following components were absent from the two recovered source folders. Filenames and installation details are pending recovery from the device.

| Component to recover | What to capture |
| --- | --- |
| MJPEG camera server | Entry point, camera/library settings, port, actual route, service startup and restart configuration |
| NEO-6M GPS reader and HTTP service | UART configuration, parser and launch files, and `/gps` response schema |
| SN74HC74N panic latch integration | GPIO reader, `/panic` HTTP handler, circuit diagram or photos, wiring notes, and latch reset behavior |
| YOLO occupancy status publisher | Code that supplies the `ai_count` consumed by `/status`, plus the status HTTP service and any IPC configuration |
| Deployment metadata | Pi OS release and architecture, dependency manifest, service units or startup scripts, and example settings with private values removed |

Use the [architecture document](../docs/architecture.md) to compare recovered payloads against the dashboard. On the device, verify streaming, valid and invalid GPS fixes, occupancy refresh, and panic latch assertion, reset, and offline behavior before marking live integration verified.
