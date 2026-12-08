# System architecture

```mermaid
flowchart LR
    Camera --> PiCamera["Pi MJPEG service"]
    PiCamera --> Vision["OpenCV + YOLOv8 vision clients"]
    GPS["NEO-6M GPS"] --> PiGPS["Pi GPS service"]
    Latch["SN74HC74N panic latch"] --> PiPanic["Pi GPIO panic service"]
    PiGPS --> Dashboard["Next.js server"]
    PiPanic --> Dashboard
    PiOccupancy["Pi occupancy status service"] --> Dashboard
    Dashboard --> Browser["Passenger and fleet views"]
```

The MJPEG clients decode JPEG frames with OpenCV and use YOLOv8 for people detection. The tracking scripts count line crossings, and the preserved tracking variant uses ByteTrack. The recovered clients display counts locally. The source that feeds those counts into the Pi occupancy status service still needs to be recovered.

The Next.js server polls the three configured hardware URLs for `bus-01` (Bus 999). It updates its in-memory bus state and serves polling APIs and a server-sent events tracking stream. Seeded fleet and route data and the simulator paths support development without live hardware. The existing admin login uses a demo cookie, and some prototype state resets on server restart.

| Pi interface | Dashboard input |
| --- | --- |
| Occupancy `GET /status` | JSON containing `ai_count`. The dashboard applies a capacity of 50 for Bus 999 and caps the displayed percentage at 100. The older desktop counter uses 60 locally. |
| GPS `GET /gps` | JSON containing `fix`, `latitude`, and `longitude`, plus optional `speed` or `speed_knots`, `altitude`, and `satellites`. Valid fixes update the bus position. Speed in knots is converted to km/h. |
| Panic `GET /panic` | JSON containing boolean `panic`. Dashboard source identifies the latch Q output as GPIO17. The dashboard updates its emergency alert on changes and marks the hardware offline when the service is unreachable. |
| Camera `GET /stream` or `/video` | An HTTP MJPEG response consumed by the desktop vision clients. |

## Occupancy presentation

The shared dashboard utility categorizes occupancy as LOW (through 30%), MED or Moderate (through 60%), HIGH (through 85%), and FULL (above 85%) using its default thresholds. Passenger views using the public label helper preserve their existing wording and cutoffs: Empty at zero, Seats Available below 60%, Almost Full below 90%, and Full at 90% or higher.
