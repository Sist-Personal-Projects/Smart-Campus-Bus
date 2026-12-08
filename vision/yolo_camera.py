import os
import cv2
import requests
import numpy as np
from ultralytics import YOLO

URL = os.environ["CAMERA_STREAM_URL"]

model = YOLO("yolov8n.pt")

print("Connecting to Raspberry Pi camera...")

response = requests.get(URL, stream=True, timeout=10)

if response.status_code != 200:
    print(f"❌ Camera server returned HTTP {response.status_code}")
    raise SystemExit

print("✅ Camera connected!")
print("🤖 Starting YOLO tracking...")

buffer = b""

try:
    for chunk in response.iter_content(chunk_size=4096):
        buffer += chunk

        while True:
            start = buffer.find(b"\xff\xd8")

            if start == -1:
                break

            end = buffer.find(b"\xff\xd9", start + 2)

            if end == -1:
                break

            jpg = buffer[start:end + 2]
            buffer = buffer[end + 2:]

            frame = cv2.imdecode(
                np.frombuffer(jpg, dtype=np.uint8),
                cv2.IMREAD_COLOR
            )

            if frame is None:
                continue

            # YOLO tracking
            results = model.track(
                frame,
                persist=True,
                classes=[0],
                conf=0.35,
                verbose=False
            )

            annotated_frame = results[0].plot()

            cv2.imshow(
                "Smart Campus Bus - Person Tracking",
                annotated_frame
            )

            if cv2.waitKey(1) & 0xFF == ord("q"):
                raise SystemExit

finally:
    response.close()
    cv2.destroyAllWindows()
