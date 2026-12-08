import os
import requests

url = os.environ["CAMERA_STREAM_URL"]

print("Connecting...")

response = requests.get(url, stream=True, timeout=10)

print("Status:", response.status_code)
print("Headers:", response.headers)

for i, chunk in enumerate(response.iter_content(chunk_size=4096)):
    print("Received chunk:", len(chunk), "bytes")

    if i >= 10:
        break

response.close()
