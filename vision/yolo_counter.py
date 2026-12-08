import os
import cv2
import requests
import numpy as np
from ultralytics import YOLO
import math


# ============================================================
# SMART CAMPUS BUS
# YOLO + POSITION TRACKING
# DRAGGABLE DIAGONAL VIRTUAL LINE
#
# Mouse:
#   Drag either endpoint of the line
#
# Keyboard:
#   A = move line left
#   D = move line right
#   W = move line up
#   S = move line down
#   R = reset
#   ESC = quit
#
# No ByteTrack IDs are used for counting.
# ============================================================


# ============================================================
# CAMERA
# ============================================================

STREAM_URL = os.environ["CAMERA_STREAM_URL"]


# ============================================================
# YOLO SETTINGS
# ============================================================

CONFIDENCE = 0.20

BUS_CAPACITY = 60


# ============================================================
# INITIAL DIAGONAL LINE
#
# Change these if you want a different starting position.
#
#        ●
#         \
#          \
#           \
#            ●
# ============================================================

line = {
    "x1": 110,
    "y1": 40,

    "x2": 280,
    "y2": 450
}


# ============================================================
# MOUSE DRAG SETTINGS
# ============================================================

DRAG_RADIUS = 20

dragging_endpoint = None


# ============================================================
# COUNTING SETTINGS
# ============================================================

MIN_TRACK_FRAMES = 3

MAX_MATCH_DISTANCE = 100

MAX_MISSING_FRAMES = 15

COUNT_COOLDOWN_FRAMES = 20


# ============================================================
# TRACK STORAGE
# ============================================================

tracks = {}

next_track_id = 0


# ============================================================
# COUNTERS
# ============================================================

entry_count = 0

exit_count = 0

passenger_count = 0

frame_number = 0


# ============================================================
# KEYBOARD MOVEMENT
# ============================================================

MOVE_STEP = 5


# ============================================================
# DISTANCE FUNCTION
# ============================================================

def distance(x1, y1, x2, y2):

    return math.sqrt(
        (x1 - x2) ** 2
        +
        (y1 - y2) ** 2
    )


# ============================================================
# POINT SIDE OF LINE
#
# Works for vertical, horizontal or diagonal lines.
# ============================================================

def point_side(px, py):

    x1 = line["x1"]
    y1 = line["y1"]

    x2 = line["x2"]
    y2 = line["y2"]

    value = (
        (x2 - x1) * (py - y1)
        -
        (y2 - y1) * (px - x1)
    )

    if value > 0:
        return 1

    if value < 0:
        return -1

    return 0


# ============================================================
# CREATE TRACK
# ============================================================

def create_track(cx, cy, side):

    global next_track_id

    track_id = next_track_id

    next_track_id += 1

    tracks[track_id] = {

        "cx": cx,

        "cy": cy,

        "side": side,

        "frames": 1,

        "missing": 0,

        "counted": False,

        "last_count_frame": -999
    }


# ============================================================
# MOUSE CALLBACK
# ============================================================

def mouse_callback(event, x, y, flags, param):

    global dragging_endpoint

    # --------------------------------------------------------
    # LEFT MOUSE BUTTON PRESSED
    # --------------------------------------------------------

    if event == cv2.EVENT_LBUTTONDOWN:

        d1 = distance(
            x,
            y,
            line["x1"],
            line["y1"]
        )

        d2 = distance(
            x,
            y,
            line["x2"],
            line["y2"]
        )

        if d1 <= DRAG_RADIUS:

            dragging_endpoint = 1

        elif d2 <= DRAG_RADIUS:

            dragging_endpoint = 2


    # --------------------------------------------------------
    # MOUSE MOVEMENT WHILE DRAGGING
    # --------------------------------------------------------

    elif event == cv2.EVENT_MOUSEMOVE:

        if dragging_endpoint == 1:

            line["x1"] = x

            line["y1"] = y

        elif dragging_endpoint == 2:

            line["x2"] = x

            line["y2"] = y


    # --------------------------------------------------------
    # LEFT MOUSE BUTTON RELEASED
    # --------------------------------------------------------

    elif event == cv2.EVENT_LBUTTONUP:

        dragging_endpoint = None


# ============================================================
# LOAD YOLO
# ============================================================

print("Loading YOLO model...")

model = YOLO("yolov8n.pt")

print("YOLO model loaded!")


# ============================================================
# CONNECT TO CAMERA
# ============================================================

print("Connecting to Raspberry Pi camera...")

try:

    response = requests.get(
        STREAM_URL,
        stream=True,
        timeout=(10, None)
    )

except requests.exceptions.RequestException as e:

    print("❌ Could not connect to Raspberry Pi camera.")

    print(e)

    raise SystemExit


if response.status_code != 200:

    print(
        f"❌ Camera server returned "
        f"HTTP {response.status_code}"
    )

    response.close()

    raise SystemExit


print("✅ Camera connected!")

print("🤖 Starting YOLO counter...")


# ============================================================
# WINDOW
# ============================================================

WINDOW_NAME = "Smart Campus Bus - Draggable Gate"

cv2.namedWindow(
    WINDOW_NAME,
    cv2.WINDOW_NORMAL
)

cv2.setMouseCallback(
    WINDOW_NAME,
    mouse_callback
)


# ============================================================
# JPEG BUFFER
# ============================================================

buffer = b""


# ============================================================
# MAIN LOOP
# ============================================================

try:

    for chunk in response.iter_content(
        chunk_size=4096
    ):

        if not chunk:

            continue

        buffer += chunk


        # ====================================================
        # FIND JPEG
        # ====================================================

        while True:

            start = buffer.find(
                b"\xff\xd8"
            )

            if start == -1:

                break


            end = buffer.find(
                b"\xff\xd9",
                start + 2
            )

            if end == -1:

                break


            jpg = buffer[
                start:end + 2
            ]

            buffer = buffer[
                end + 2:
            ]


            # =================================================
            # DECODE
            # =================================================

            frame = cv2.imdecode(
                np.frombuffer(
                    jpg,
                    dtype=np.uint8
                ),
                cv2.IMREAD_COLOR
            )


            if frame is None:

                continue


            frame_number += 1


            height, width = frame.shape[:2]


            # =================================================
            # KEEP ENDPOINTS INSIDE IMAGE
            # =================================================

            line["x1"] = max(
                0,
                min(
                    line["x1"],
                    width - 1
                )
            )

            line["x2"] = max(
                0,
                min(
                    line["x2"],
                    width - 1
                )
            )

            line["y1"] = max(
                0,
                min(
                    line["y1"],
                    height - 1
                )
            )

            line["y2"] = max(
                0,
                min(
                    line["y2"],
                    height - 1
                )
            )


            # =================================================
            # DRAW VIRTUAL LINE
            # =================================================

            cv2.line(
                frame,

                (
                    line["x1"],
                    line["y1"]
                ),

                (
                    line["x2"],
                    line["y2"]
                ),

                (0, 255, 255),

                4
            )


            # =================================================
            # DRAW DRAG HANDLES
            # =================================================

            cv2.circle(
                frame,

                (
                    line["x1"],
                    line["y1"]
                ),

                10,

                (255, 255, 255),

                -1
            )


            cv2.circle(
                frame,

                (
                    line["x2"],
                    line["y2"]
                ),

                10,

                (255, 255, 255),

                -1
            )


            cv2.circle(
                frame,

                (
                    line["x1"],
                    line["y1"]
                ),

                6,

                (0, 255, 255),

                -1
            )


            cv2.circle(
                frame,

                (
                    line["x2"],
                    line["y2"]
                ),

                6,

                (0, 255, 255),

                -1
            )


            # =================================================
            # YOLO PERSON DETECTION
            # =================================================

            results = model(
                frame,

                classes=[0],

                conf=CONFIDENCE,

                verbose=False
            )


            result = results[0]


            # =================================================
            # GET DETECTIONS
            # =================================================

            detections = []


            if (
                result.boxes is not None
                and
                len(result.boxes) > 0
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


                    cx = int(
                        (x1 + x2) / 2
                    )

                    cy = int(
                        (y1 + y2) / 2
                    )


                    detections.append({

                        "x1": x1,

                        "y1": y1,

                        "x2": x2,

                        "y2": y2,

                        "cx": cx,

                        "cy": cy,

                        "confidence":
                            float(confidence)
                    })


            # =================================================
            # MATCH DETECTIONS
            # =================================================

            unmatched = set(
                range(
                    len(detections)
                )
            )

            matched_tracks = set()

            candidates = []


            for track_id, track in tracks.items():

                for detection_index, detection in enumerate(
                    detections
                ):

                    d = distance(

                        track["cx"],
                        track["cy"],

                        detection["cx"],
                        detection["cy"]
                    )


                    if d <= MAX_MATCH_DISTANCE:

                        candidates.append(
                            (
                                d,
                                track_id,
                                detection_index
                            )
                        )


            candidates.sort(
                key=lambda x: x[0]
            )


            # =================================================
            # APPLY MATCHES
            # =================================================

            for (
                d,
                track_id,
                detection_index
            ) in candidates:


                if track_id in matched_tracks:

                    continue


                if detection_index not in unmatched:

                    continue


                track = tracks[
                    track_id
                ]

                detection = detections[
                    detection_index
                ]


                old_x = track["cx"]

                old_y = track["cy"]


                new_x = detection["cx"]

                new_y = detection["cy"]


                # =============================================
                # OLD SIDE
                # =============================================

                old_side = point_side(
                    old_x,
                    old_y
                )


                # =============================================
                # NEW SIDE
                # =============================================

                new_side = point_side(
                    new_x,
                    new_y
                )


                # =============================================
                # UPDATE POSITION
                # =============================================

                track["cx"] = new_x

                track["cy"] = new_y

                track["frames"] += 1

                track["missing"] = 0


                matched_tracks.add(
                    track_id
                )

                unmatched.discard(
                    detection_index
                )


                # =============================================
                # CROSSING DETECTED
                # =============================================

                if (
                    old_side != 0
                    and
                    new_side != 0
                    and
                    old_side != new_side
                ):


                    track_ready = (
                        track["frames"]
                        >=
                        MIN_TRACK_FRAMES
                    )


                    cooldown_ok = (
                        frame_number
                        -
                        track["last_count_frame"]
                        >=
                        COUNT_COOLDOWN_FRAMES
                    )


                    if (
                        track_ready
                        and
                        cooldown_ok
                        and
                        not track["counted"]
                    ):


                        # =====================================
                        # ENTRY
                        #
                        # -1 -> +1
                        # =====================================

                        if (
                            old_side == -1
                            and
                            new_side == 1
                        ):


                            entry_count += 1


                            passenger_count = min(

                                max(
                                    entry_count
                                    -
                                    exit_count,

                                    0
                                ),

                                BUS_CAPACITY
                            )


                            track["counted"] = True


                            track[
                                "last_count_frame"
                            ] = frame_number


                            print(
                                "🟢 ENTRY | "
                                f"Passengers = "
                                f"{passenger_count}"
                            )


                        # =====================================
                        # EXIT
                        #
                        # +1 -> -1
                        # =====================================

                        elif (
                            old_side == 1
                            and
                            new_side == -1
                        ):


                            if passenger_count > 0:

                                exit_count += 1


                                passenger_count = max(

                                    entry_count
                                    -
                                    exit_count,

                                    0
                                )


                                print(
                                    "🔴 EXIT | "
                                    f"Passengers = "
                                    f"{passenger_count}"
                                )

                            else:

                                print(
                                    "⚠️ EXIT ignored | "
                                    "Bus already empty"
                                )


                            track["counted"] = True


                            track[
                                "last_count_frame"
                            ] = frame_number


                # =============================================
                # UPDATE SIDE
                # =============================================

                if new_side != 0:

                    track["side"] = new_side


                # =============================================
                # DRAW PERSON
                # =============================================

                cv2.rectangle(
                    frame,

                    (
                        detection["x1"],
                        detection["y1"]
                    ),

                    (
                        detection["x2"],
                        detection["y2"]
                    ),

                    (0, 255, 0),

                    2
                )


                # =============================================
                # CENTER
                # =============================================

                cv2.circle(
                    frame,

                    (
                        new_x,
                        new_y
                    ),

                    6,

                    (0, 255, 255),

                    -1
                )


            # =================================================
            # CREATE TRACKS FOR NEW PEOPLE
            # =================================================

            for detection_index in unmatched:

                detection = detections[
                    detection_index
                ]


                cx = detection["cx"]

                cy = detection["cy"]


                side = point_side(
                    cx,
                    cy
                )


                if side == 0:

                    side = 1


                create_track(
                    cx,
                    cy,
                    side
                )


                cv2.rectangle(
                    frame,

                    (
                        detection["x1"],
                        detection["y1"]
                    ),

                    (
                        detection["x2"],
                        detection["y2"]
                    ),

                    (255, 255, 0),

                    2
                )


                cv2.circle(
                    frame,

                    (
                        cx,
                        cy
                    ),

                    6,

                    (0, 255, 255),

                    -1
                )


            # =================================================
            # HANDLE MISSING TRACKS
            # =================================================

            for track_id in list(
                tracks.keys()
            ):


                if track_id not in matched_tracks:

                    tracks[
                        track_id
                    ][
                        "missing"
                    ] += 1


                    if (
                        tracks[
                            track_id
                        ][
                            "missing"
                        ]
                        >
                        MAX_MISSING_FRAMES
                    ):

                        del tracks[
                            track_id
                        ]


            # =================================================
            # COUNTER PANEL
            # =================================================

            panel_top = max(
                height - 135,
                0
            )


            cv2.rectangle(
                frame,

                (
                    10,
                    panel_top
                ),

                (
                    330,
                    height - 10
                ),

                (0, 0, 0),

                -1
            )


            # =================================================
            # ENTRY
            # =================================================

            cv2.putText(
                frame,

                f"ENTRY : {entry_count}",

                (
                    20,
                    panel_top + 30
                ),

                cv2.FONT_HERSHEY_SIMPLEX,

                0.65,

                (0, 255, 0),

                2
            )


            # =================================================
            # EXIT
            # =================================================

            cv2.putText(
                frame,

                f"EXIT  : {exit_count}",

                (
                    20,
                    panel_top + 65
                ),

                cv2.FONT_HERSHEY_SIMPLEX,

                0.65,

                (0, 0, 255),

                2
            )


            # =================================================
            # INSIDE
            # =================================================

            cv2.putText(
                frame,

                f"INSIDE: {passenger_count}",

                (
                    20,
                    panel_top + 100
                ),

                cv2.FONT_HERSHEY_SIMPLEX,

                0.65,

                (255, 255, 255),

                2
            )


            # =================================================
            # INSTRUCTIONS
            # =================================================

            cv2.putText(
                frame,

                "DRAG WHITE DOTS = CHANGE ANGLE",

                (
                    360,
                    height - 115
                ),

                cv2.FONT_HERSHEY_SIMPLEX,

                0.50,

                (255, 255, 255),

                1
            )


            cv2.putText(
                frame,

                "A/D = LEFT/RIGHT",

                (
                    360,
                    height - 90
                ),

                cv2.FONT_HERSHEY_SIMPLEX,

                0.50,

                (255, 255, 255),

                1
            )


            cv2.putText(
                frame,

                "W/S = UP/DOWN",

                (
                    360,
                    height - 65
                ),

                cv2.FONT_HERSHEY_SIMPLEX,

                0.50,

                (255, 255, 255),

                1
            )


            cv2.putText(
                frame,

                "R = RESET    ESC = QUIT",

                (
                    360,
                    height - 40
                ),

                cv2.FONT_HERSHEY_SIMPLEX,

                0.50,

                (255, 255, 255),

                1
            )


            # =================================================
            # SHOW
            # =================================================

            cv2.imshow(
                WINDOW_NAME,
                frame
            )


            # =================================================
            # KEYBOARD
            # =================================================

            key = cv2.waitKey(1) & 0xFF


            # =================================================
            # ESC
            # =================================================

            if key == 27:

                raise KeyboardInterrupt


            # =================================================
            # A = MOVE LINE LEFT
            # =================================================

            elif key == ord("a"):

                line["x1"] -= MOVE_STEP

                line["x2"] -= MOVE_STEP


            # =================================================
            # D = MOVE LINE RIGHT
            # =================================================

            elif key == ord("d"):

                line["x1"] += MOVE_STEP

                line["x2"] += MOVE_STEP


            # =================================================
            # W = MOVE LINE UP
            # =================================================

            elif key == ord("w"):

                line["y1"] -= MOVE_STEP

                line["y2"] -= MOVE_STEP


            # =================================================
            # S = MOVE LINE DOWN
            # =================================================

            elif key == ord("s"):

                line["y1"] += MOVE_STEP

                line["y2"] += MOVE_STEP


            # =================================================
            # R = RESET
            # =================================================

            elif key == ord("r"):

                entry_count = 0

                exit_count = 0

                passenger_count = 0

                tracks.clear()

                next_track_id = 0

                print(
                    "🔄 Counter reset."
                )


# ============================================================
# STOP
# ============================================================

except KeyboardInterrupt:

    print(
        "\nStopping..."
    )


finally:

    response.close()

    cv2.destroyAllWindows()

    print(
        "Passenger counter stopped."
    )
