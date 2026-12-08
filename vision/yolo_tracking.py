import os
import cv2
import requests
import numpy as np
from ultralytics import YOLO
import math
import time
import threading
from collections import deque


# ============================================================
# SETTINGS
# ============================================================

CAMERA_URL = os.environ["CAMERA_STREAM_URL"]

CONFIDENCE = 0.25

# Starting passenger count
AI_COUNT = 0

# Maximum passenger count
MAX_COUNT = 50

# Minimum horizontal movement required for crossing
CROSSING_DISTANCE = 12

# Prevent repeated crossings
COOLDOWN_SECONDS = 1.0

# Line movement
LINE_MOVE_STEP = 10

# Maximum number of frames waiting in memory
# Keeping this very small prevents old-frame delay.
MAX_FRAME_QUEUE = 1


# ============================================================
# WINDOW
# ============================================================

WINDOW_NAME = "Smart Campus Bus - AI Passenger Counting"


# ============================================================
# RESET BUTTON
# ============================================================

RESET_BUTTON_WIDTH = 130
RESET_BUTTON_HEIGHT = 50
RESET_BUTTON_MARGIN = 15


# ============================================================
# CROSSING STATE
# ============================================================

previous_positions = []

last_crossing_time = 0


# ============================================================
# VIRTUAL LINE
# ============================================================

line_start = None
line_end = None

dragging_point = None


# ============================================================
# CAMERA FRAME BUFFER
# ============================================================

latest_frame = None
frame_lock = threading.Lock()

camera_running = True


# ============================================================
# RESET AI SYSTEM
# ============================================================

def reset_system():

    global AI_COUNT
    global previous_positions
    global last_crossing_time

    print()
    print("==============================================")
    print(" RESET BUTTON PRESSED")
    print("==============================================")

    AI_COUNT = 0

    previous_positions = []

    last_crossing_time = 0

    print("AI COUNT = 0")
    print("SYSTEM RESET COMPLETE")

    print("==============================================")
    print()


# ============================================================
# GEOMETRY
# ============================================================

def point_side(px, py, x1, y1, x2, y2):

    return (
        (x2 - x1) * (py - y1)
        - (y2 - y1) * (px - x1)
    )


def side_sign(value):

    if value > 0:
        return 1

    if value < 0:
        return -1

    return 0


# ============================================================
# MOUSE CONTROL
# ============================================================

def mouse_callback(event, x, y, flags, param):

    global line_start
    global line_end
    global dragging_point

    if param is None:
        return

    frame_width, frame_height = param

    # --------------------------------------------------------
    # RESET BUTTON
    # --------------------------------------------------------

    if event == cv2.EVENT_LBUTTONDOWN:

        reset_x1 = (
            frame_width
            - RESET_BUTTON_WIDTH
            - RESET_BUTTON_MARGIN
        )

        reset_y1 = RESET_BUTTON_MARGIN

        reset_x2 = (
            frame_width
            - RESET_BUTTON_MARGIN
        )

        reset_y2 = (
            RESET_BUTTON_MARGIN
            + RESET_BUTTON_HEIGHT
        )

        if (
            reset_x1 <= x <= reset_x2
            and reset_y1 <= y <= reset_y2
        ):

            reset_system()

            return

    # --------------------------------------------------------
    # LINE CONTROL
    # --------------------------------------------------------

    if line_start is None or line_end is None:
        return

    # --------------------------------------------------------
    # START DRAGGING
    # --------------------------------------------------------

    if event == cv2.EVENT_LBUTTONDOWN:

        distance_start = math.hypot(
            x - line_start[0],
            y - line_start[1]
        )

        distance_end = math.hypot(
            x - line_end[0],
            y - line_end[1]
        )

        if distance_start < 25:

            dragging_point = "start"

        elif distance_end < 25:

            dragging_point = "end"

    # --------------------------------------------------------
    # DRAG
    # --------------------------------------------------------

    elif event == cv2.EVENT_MOUSEMOVE:

        if dragging_point == "start":

            line_start = (x, y)

        elif dragging_point == "end":

            line_end = (x, y)

    # --------------------------------------------------------
    # RELEASE
    # --------------------------------------------------------

    elif event == cv2.EVENT_LBUTTONUP:

        dragging_point = None


# ============================================================
# CAMERA READER
# ============================================================

def camera_reader():

    global latest_frame
    global camera_running

    print()
    print("Connecting to Raspberry Pi camera...")
    print(CAMERA_URL)

    try:

        response = requests.get(
            CAMERA_URL,
            stream=True,
            timeout=(10, None)
        )

    except requests.exceptions.RequestException as e:

        print()
        print("Could not connect to Raspberry Pi camera.")
        print(e)

        camera_running = False

        return

    if response.status_code != 200:

        print(
            f"Camera server returned HTTP "
            f"{response.status_code}"
        )

        response.close()

        camera_running = False

        return

    print("Camera connected!")
    print()

    buffer = b""

    try:

        for chunk in response.iter_content(
            chunk_size=8192
        ):

            if not camera_running:
                break

            if not chunk:
                continue

            buffer += chunk

            while True:

                # ------------------------------------------------
                # Find JPEG start
                # ------------------------------------------------

                start = buffer.find(
                    b"\xff\xd8"
                )

                if start == -1:

                    # Prevent unlimited buffer growth
                    if len(buffer) > 100000:
                        buffer = buffer[-2:]

                    break

                # ------------------------------------------------
                # Find JPEG end
                # ------------------------------------------------

                end = buffer.find(
                    b"\xff\xd9",
                    start + 2
                )

                if end == -1:

                    # Keep only the current JPEG
                    buffer = buffer[start:]

                    break

                jpg = buffer[
                    start:end + 2
                ]

                buffer = buffer[
                    end + 2:
                ]

                # ------------------------------------------------
                # Decode JPEG
                # ------------------------------------------------

                frame = cv2.imdecode(
                    np.frombuffer(
                        jpg,
                        dtype=np.uint8
                    ),
                    cv2.IMREAD_COLOR
                )

                if frame is None:
                    continue

                # ------------------------------------------------
                # IMPORTANT:
                # Always replace old frame.
                # Never queue old frames.
                # ------------------------------------------------

                with frame_lock:

                    latest_frame = frame

    except Exception as e:

        print()
        print("Camera reader error:")
        print(e)

    finally:

        response.close()

        camera_running = False


# ============================================================
# START
# ============================================================

print()
print("==============================================")
print(" Smart Campus Bus - AI Passenger Counter")
print("==============================================")
print()

print("Loading YOLO model...")

model = YOLO("yolov8n.pt")

print("YOLO model loaded!")
print()


# ============================================================
# START CAMERA THREAD
# ============================================================

camera_thread = threading.Thread(
    target=camera_reader,
    daemon=True
)

camera_thread.start()


# ============================================================
# WAIT FOR FIRST FRAME
# ============================================================

print("Waiting for first camera frame...")

while latest_frame is None:

    if not camera_running:

        print("Camera connection failed.")

        raise SystemExit

    time.sleep(0.01)


print("First camera frame received.")
print()


# ============================================================
# CREATE WINDOW
# ============================================================

cv2.namedWindow(WINDOW_NAME)

cv2.setMouseCallback(
    WINDOW_NAME,
    mouse_callback
)


# ============================================================
# FRAME INITIALIZATION
# ============================================================

line_initialized = False


# ============================================================
# MAIN LOOP
# ============================================================

try:

    while camera_running:

        # --------------------------------------------------------
        # Get newest frame only
        # --------------------------------------------------------

        with frame_lock:

            if latest_frame is None:
                continue

            frame = latest_frame.copy()

        # --------------------------------------------------------
        # Initialize line
        # --------------------------------------------------------

        if not line_initialized:

            height, width = frame.shape[:2]

            line_start = (
                int(width * 0.35),
                int(height * 0.25)
            )

            line_end = (
                int(width * 0.35),
                int(height * 0.75)
            )

            line_initialized = True

        # --------------------------------------------------------
        # Frame size
        # --------------------------------------------------------

        height, width = frame.shape[:2]

        cv2.setMouseCallback(
            WINDOW_NAME,
            mouse_callback,
            (width, height)
        )


        # ========================================================
        # YOLO DETECTION
        # ========================================================

        results = model.track(
            frame,
            persist=True,
            tracker="bytetrack.yaml",
            classes=[0],
            conf=CONFIDENCE,
            verbose=False
        )

        result = results[0]


        # ========================================================
        # DRAW VIRTUAL LINE
        # ========================================================

        cv2.line(
            frame,
            line_start,
            line_end,
            (0, 0, 255),
            3
        )

        cv2.circle(
            frame,
            line_start,
            10,
            (255, 255, 0),
            -1
        )

        cv2.circle(
            frame,
            line_end,
            10,
            (255, 255, 0),
            -1
        )


        # ========================================================
        # DETECT PEOPLE
        # ========================================================

        current_positions = []

        if (
            result.boxes is not None
            and len(result.boxes) > 0
        ):

            boxes = (
                result.boxes.xyxy
                .cpu()
                .numpy()
            )

            confidences = (
                result.boxes.conf
                .cpu()
                .numpy()
            )

            for box, confidence in zip(
                boxes,
                confidences
            ):

                x1, y1, x2, y2 = map(
                    int,
                    box
                )

                # ------------------------------------------------
                # Person center
                # ------------------------------------------------

                center_x = int(
                    (x1 + x2) / 2
                )

                center_y = int(
                    (y1 + y2) / 2
                )

                # ------------------------------------------------
                # Draw person
                # ------------------------------------------------

                cv2.rectangle(
                    frame,
                    (x1, y1),
                    (x2, y2),
                    (0, 255, 0),
                    2
                )

                cv2.circle(
                    frame,
                    (center_x, center_y),
                    5,
                    (255, 0, 0),
                    -1
                )

                label = (
                    f"Person "
                    f"{confidence:.2f}"
                )

                cv2.putText(
                    frame,
                    label,
                    (
                        x1,
                        max(y1 - 8, 20)
                    ),
                    cv2.FONT_HERSHEY_SIMPLEX,
                    0.55,
                    (0, 255, 0),
                    2
                )

                # ------------------------------------------------
                # Position relative to line
                # ------------------------------------------------

                side = point_side(
                    center_x,
                    center_y,
                    line_start[0],
                    line_start[1],
                    line_end[0],
                    line_end[1]
                )

                sign = side_sign(side)

                current_positions.append(
                    (
                        center_x,
                        center_y,
                        sign
                    )
                )


        # ========================================================
        # CROSSING DETECTION
        # ========================================================

        current_time = time.time()

        if (
            current_positions
            and previous_positions
        ):

            for current in current_positions:

                cx, cy, current_side = current

                # ------------------------------------------------
                # Find nearest previous position
                # ------------------------------------------------

                nearest_previous = None

                nearest_distance = float("inf")

                for previous in previous_positions:

                    px, py, previous_side = previous

                    distance = math.hypot(
                        cx - px,
                        cy - py
                    )

                    if distance < nearest_distance:

                        nearest_distance = distance

                        nearest_previous = previous

                if nearest_previous is None:
                    continue

                px, py, previous_side = (
                    nearest_previous
                )

                # ------------------------------------------------
                # Must be reasonably close
                # ------------------------------------------------

                if nearest_distance > 100:
                    continue

                # ------------------------------------------------
                # Side change
                # ------------------------------------------------

                if (
                    previous_side != 0
                    and current_side != 0
                    and previous_side != current_side
                ):

                    # ------------------------------------------------
                    # Cooldown
                    # ------------------------------------------------

                    if (
                        current_time
                        - last_crossing_time
                        < COOLDOWN_SECONDS
                    ):

                        continue

                    movement_x = cx - px


                    # =================================================
                    # LEFT → RIGHT = ENTRY
                    # =================================================

                    if movement_x > CROSSING_DISTANCE:

                        AI_COUNT += 1

                        if AI_COUNT > MAX_COUNT:
                            AI_COUNT = MAX_COUNT

                        print(
                            f"ENTRY detected "
                            f"→ AI COUNT = {AI_COUNT}"
                        )

                        cv2.putText(
                            frame,
                            "ENTRY",
                            (50, 80),
                            cv2.FONT_HERSHEY_SIMPLEX,
                            1.2,
                            (0, 255, 0),
                            3
                        )


                    # =================================================
                    # RIGHT → LEFT = EXIT
                    # =================================================

                    elif movement_x < -CROSSING_DISTANCE:

                        AI_COUNT -= 1

                        if AI_COUNT < 0:
                            AI_COUNT = 0

                        print(
                            f"EXIT detected "
                            f"→ AI COUNT = {AI_COUNT}"
                        )

                        cv2.putText(
                            frame,
                            "EXIT",
                            (50, 80),
                            cv2.FONT_HERSHEY_SIMPLEX,
                            1.2,
                            (0, 0, 255),
                            3
                        )


                    last_crossing_time = current_time


        # ========================================================
        # SAVE POSITIONS
        # ========================================================

        previous_positions = current_positions


        # ========================================================
        # DISPLAY AI COUNT
        # ========================================================

        cv2.rectangle(
            frame,
            (15, 15),
            (280, 65),
            (0, 0, 0),
            -1
        )

        cv2.putText(
            frame,
            f"AI COUNT: {AI_COUNT}",
            (25, 50),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.9,
            (255, 255, 255),
            2
        )


        # ========================================================
        # RESET BUTTON
        # ========================================================

        reset_x1 = (
            width
            - RESET_BUTTON_WIDTH
            - RESET_BUTTON_MARGIN
        )

        reset_y1 = RESET_BUTTON_MARGIN

        reset_x2 = (
            width
            - RESET_BUTTON_MARGIN
        )

        reset_y2 = (
            RESET_BUTTON_MARGIN
            + RESET_BUTTON_HEIGHT
        )

        cv2.rectangle(
            frame,
            (reset_x1, reset_y1),
            (reset_x2, reset_y2),
            (0, 0, 0),
            -1
        )

        cv2.rectangle(
            frame,
            (reset_x1, reset_y1),
            (reset_x2, reset_y2),
            (255, 255, 255),
            2
        )

        cv2.putText(
            frame,
            "RESET",
            (
                reset_x1 + 25,
                reset_y1 + 34
            ),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.75,
            (255, 255, 255),
            2
        )


        # ========================================================
        # INSTRUCTIONS
        # ========================================================

        cv2.putText(
            frame,
            "A/D = Move Line",
            (15, frame.shape[0] - 70),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.55,
            (255, 255, 255),
            2
        )

        cv2.putText(
            frame,
            "R = Reset   Q = Quit",
            (15, frame.shape[0] - 45),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.55,
            (255, 255, 255),
            2
        )

        cv2.putText(
            frame,
            "Drag yellow endpoints to change line angle",
            (15, frame.shape[0] - 18),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.55,
            (255, 255, 255),
            2
        )


        # ========================================================
        # SHOW
        # ========================================================

        cv2.imshow(
            WINDOW_NAME,
            frame
        )


        # ========================================================
        # KEYBOARD
        # ========================================================

        key = cv2.waitKey(1) & 0xFF


        # --------------------------------------------------------
        # A = MOVE LINE LEFT
        # --------------------------------------------------------

        if key == ord("a") or key == ord("A"):

            line_start = (
                line_start[0] - LINE_MOVE_STEP,
                line_start[1]
            )

            line_end = (
                line_end[0] - LINE_MOVE_STEP,
                line_end[1]
            )


        # --------------------------------------------------------
        # D = MOVE LINE RIGHT
        # --------------------------------------------------------

        elif key == ord("d") or key == ord("D"):

            line_start = (
                line_start[0] + LINE_MOVE_STEP,
                line_start[1]
            )

            line_end = (
                line_end[0] + LINE_MOVE_STEP,
                line_end[1]
            )


        # --------------------------------------------------------
        # R = RESET
        # --------------------------------------------------------

        elif key == ord("r") or key == ord("R"):

            reset_system()


        # --------------------------------------------------------
        # Q = QUIT
        # --------------------------------------------------------

        elif key == ord("q") or key == ord("Q"):

            break


except KeyboardInterrupt:

    print()
    print("Stopping AI passenger counter...")


except Exception as e:

    print()
    print("==============================================")
    print("AI PASSENGER COUNTER ERROR")
    print("==============================================")
    print("ERROR:", e)

    import traceback

    traceback.print_exc()


finally:

    camera_running = False

    cv2.destroyAllWindows()

    print("AI passenger counter stopped.")
