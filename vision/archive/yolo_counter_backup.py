import os
import cv2
import requests
import numpy as np
import math
from ultralytics import YOLO


# ============================================================
# SETTINGS
# ============================================================

STREAM_URL = os.environ["CAMERA_STREAM_URL"]

CONFIDENCE = 0.15
BUS_CAPACITY = 60

MOVE_STEP = 5
ROTATE_STEP = 2

# Minimum number of frames a track must exist before
# it is allowed to participate in counting.
MIN_TRACK_FRAMES = 3

# Prevent very fast repeated crossing events.
CROSSING_COOLDOWN_FRAMES = 15


# ============================================================
# LIVE LINE SETTINGS
# ============================================================

LINE1_X = 110
LINE1_Y = 300
LINE1_LENGTH = 600
LINE1_ANGLE = 90

LINE2_X = 265
LINE2_Y = 300
LINE2_LENGTH = 600
LINE2_ANGLE = 90


# ============================================================
# COUNTERS
# ============================================================

entry_count = 0
exit_count = 0
passenger_count = 0


# ============================================================
# TRACK STATES
#
# One state belongs to each YOLO tracking ID.
#
# state:
#   none   = nothing crossed yet
#   line1  = LINE 1 was crossed first
#   line2  = LINE 2 was crossed first
#
# last_event_frame prevents jitter/repeated crossings.
# ============================================================

tracks = {}

frame_number = 0


# ============================================================
# LINE GEOMETRY
# ============================================================

def get_line_points(x, y, length, angle):

    angle_rad = math.radians(angle)

    dx = math.cos(angle_rad) * length / 2
    dy = math.sin(angle_rad) * length / 2

    x1 = int(x - dx)
    y1 = int(y - dy)

    x2 = int(x + dx)
    y2 = int(y + dy)

    return x1, y1, x2, y2


# ============================================================
# DETERMINE WHICH SIDE OF A LINE A POINT IS ON
# ============================================================

def point_side(px, py, x1, y1, x2, y2):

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
# LOAD YOLO
# ============================================================

print("Loading YOLO model...")

model = YOLO("yolov8n.pt")

print("YOLO model loaded!")


# ============================================================
# CONNECT TO RASPBERRY PI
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
print("🚍 Starting YOLO + ByteTrack passenger counter...")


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

        while True:

            # ------------------------------------------------
            # FIND JPEG START
            # ------------------------------------------------

            start = buffer.find(
                b"\xff\xd8"
            )

            if start == -1:
                break


            # ------------------------------------------------
            # FIND JPEG END
            # ------------------------------------------------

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


            # ------------------------------------------------
            # DECODE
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


            frame_number += 1

            frame_height, frame_width = (
                frame.shape[:2]
            )


            # =================================================
            # LINE POINTS
            # =================================================

            l1_x1, l1_y1, l1_x2, l1_y2 = (
                get_line_points(
                    LINE1_X,
                    LINE1_Y,
                    LINE1_LENGTH,
                    LINE1_ANGLE
                )
            )

            l2_x1, l2_y1, l2_x2, l2_y2 = (
                get_line_points(
                    LINE2_X,
                    LINE2_Y,
                    LINE2_LENGTH,
                    LINE2_ANGLE
                )
            )


            # =================================================
            # DRAW LINE 1
            # =================================================

            cv2.line(
                frame,
                (l1_x1, l1_y1),
                (l1_x2, l1_y2),
                (255, 0, 0),
                3
            )


            # =================================================
            # DRAW LINE 2
            # =================================================

            cv2.line(
                frame,
                (l2_x1, l2_y1),
                (l2_x2, l2_y2),
                (0, 0, 255),
                3
            )


            # =================================================
            # LINE CENTERS
            # =================================================

            cv2.circle(
                frame,
                (LINE1_X, LINE1_Y),
                6,
                (255, 0, 0),
                -1
            )

            cv2.circle(
                frame,
                (LINE2_X, LINE2_Y),
                6,
                (0, 0, 255),
                -1
            )


            # =================================================
            # LABELS
            # =================================================

            cv2.putText(
                frame,
                "LINE 1",
                (
                    LINE1_X + 10,
                    LINE1_Y - 10
                ),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7,
                (255, 0, 0),
                2
            )

            cv2.putText(
                frame,
                "LINE 2",
                (
                    LINE2_X + 10,
                    LINE2_Y - 10
                ),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7,
                (0, 0, 255),
                2
            )


            # =================================================
            # YOLO + BYTE TRACK
            # =================================================

            results = model.track(
                frame,
                persist=True,
                tracker="bytetrack.yaml",
                classes=[0],
                conf=CONFIDENCE,
                verbose=False
            )

            result = results[0]


            # =================================================
            # GET TRACKED PERSONS
            # =================================================

            if (
                result.boxes is not None
                and len(result.boxes) > 0
                and result.boxes.id is not None
            ):

                boxes = (
                    result.boxes.xyxy
                    .cpu()
                    .numpy()
                )

                track_ids = (
                    result.boxes.id
                    .cpu()
                    .numpy()
                    .astype(int)
                )

                confidences = (
                    result.boxes.conf
                    .cpu()
                    .numpy()
                )


                for box, track_id, confidence in zip(
                    boxes,
                    track_ids,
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


                    # =================================================
                    # CREATE TRACK STATE
                    # =================================================

                    if track_id not in tracks:

                        side1 = point_side(
                            cx,
                            cy,
                            l1_x1,
                            l1_y1,
                            l1_x2,
                            l1_y2
                        )

                        side2 = point_side(
                            cx,
                            cy,
                            l2_x1,
                            l2_y1,
                            l2_x2,
                            l2_y2
                        )

                        tracks[track_id] = {

                            "center": (cx, cy),

                            "side1": side1,

                            "side2": side2,

                            "state": "none",

                            "track_frames": 1,

                            "last_event_frame": -999,

                            "counted_cycle": False
                        }


                        # Draw this new detection

                        cv2.rectangle(
                            frame,
                            (x1, y1),
                            (x2, y2),
                            (0, 255, 0),
                            2
                        )

                        cv2.circle(
                            frame,
                            (cx, cy),
                            5,
                            (0, 255, 255),
                            -1
                        )

                        cv2.putText(
                            frame,
                            f"ID {track_id}",
                            (
                                x1,
                                max(y1 - 10, 20)
                            ),
                            cv2.FONT_HERSHEY_SIMPLEX,
                            0.55,
                            (0, 255, 0),
                            2
                        )

                        continue


                    # =================================================
                    # EXISTING TRACK
                    # =================================================

                    person = tracks[track_id]

                    old_side1 = person["side1"]
                    old_side2 = person["side2"]

                    person["track_frames"] += 1


                    new_side1 = point_side(
                        cx,
                        cy,
                        l1_x1,
                        l1_y1,
                        l1_x2,
                        l1_y2
                    )

                    new_side2 = point_side(
                        cx,
                        cy,
                        l2_x1,
                        l2_y1,
                        l2_x2,
                        l2_y2
                    )


                    # =================================================
                    # CROSSING DETECTION
                    # =================================================

                    crossed_line1 = (
                        old_side1 != 0
                        and new_side1 != 0
                        and old_side1 != new_side1
                    )

                    crossed_line2 = (
                        old_side2 != 0
                        and new_side2 != 0
                        and old_side2 != new_side2
                    )


                    # =================================================
                    # ONLY ACCEPT STABLE TRACKS
                    # =================================================

                    track_is_ready = (
                        person["track_frames"]
                        >= MIN_TRACK_FRAMES
                    )


                    cooldown_ok = (
                        frame_number
                        -
                        person["last_event_frame"]
                        >= CROSSING_COOLDOWN_FRAMES
                    )


                    # =================================================
                    # FIRST CROSSING = LINE 1
                    # =================================================

                    if (
                        track_is_ready
                        and cooldown_ok
                        and person["state"] == "none"
                        and crossed_line1
                    ):

                        person["state"] = "line1"

                        person["last_event_frame"] = (
                            frame_number
                        )

                        print(
                            f"ID {track_id}: "
                            "Person crossed LINE 1 first"
                        )


                    # =================================================
                    # FIRST CROSSING = LINE 2
                    # =================================================

                    elif (
                        track_is_ready
                        and cooldown_ok
                        and person["state"] == "none"
                        and crossed_line2
                    ):

                        person["state"] = "line2"

                        person["last_event_frame"] = (
                            frame_number
                        )

                        print(
                            f"ID {track_id}: "
                            "Person crossed LINE 2 first"
                        )


                    # =================================================
                    # ENTRY
                    #
                    # LINE 1 → LINE 2
                    # =================================================

                    if (
                        track_is_ready
                        and cooldown_ok
                        and person["state"] == "line1"
                        and crossed_line2
                    ):

                        entry_count += 1

                        passenger_count = min(
                            max(
                                entry_count - exit_count,
                                0
                            ),
                            BUS_CAPACITY
                        )

                        person["state"] = "none"

                        person["counted_cycle"] = True

                        person["last_event_frame"] = (
                            frame_number
                        )

                        print(
                            f"🟢 ENTRY | "
                            f"ID {track_id} | "
                            f"Passengers = "
                            f"{passenger_count}"
                        )


                    # =================================================
                    # EXIT
                    #
                    # LINE 2 → LINE 1
                    # =================================================

                    elif (
                        track_is_ready
                        and cooldown_ok
                        and person["state"] == "line2"
                        and crossed_line1
                    ):

                        # Never allow passengers below zero.

                        if passenger_count > 0:

                            exit_count += 1

                            passenger_count = max(
                                entry_count - exit_count,
                                0
                            )

                            print(
                                f"🔴 EXIT | "
                                f"ID {track_id} | "
                                f"Passengers = "
                                f"{passenger_count}"
                            )

                        else:

                            print(
                                f"⚠️ EXIT ignored | "
                                f"ID {track_id} | "
                                "Bus already empty"
                            )


                        person["state"] = "none"

                        person["counted_cycle"] = True

                        person["last_event_frame"] = (
                            frame_number
                        )


                    # =================================================
                    # UPDATE TRACK
                    # =================================================

                    person["center"] = (
                        cx,
                        cy
                    )

                    person["side1"] = new_side1
                    person["side2"] = new_side2


                    # =================================================
                    # DRAW DETECTION
                    # =================================================

                    cv2.rectangle(
                        frame,
                        (x1, y1),
                        (x2, y2),
                        (0, 255, 0),
                        2
                    )

                    cv2.circle(
                        frame,
                        (cx, cy),
                        5,
                        (0, 255, 255),
                        -1
                    )

                    cv2.putText(
                        frame,
                        f"ID {track_id}",
                        (
                            x1,
                            max(y1 - 10, 20)
                        ),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.55,
                        (0, 255, 0),
                        2
                    )


            # =================================================
            # REMOVE VERY OLD TRACKS
            # =================================================

            # ByteTrack IDs are temporary.
            # We don't keep states forever.
            #
            # If a track disappears completely, YOLO will
            # eventually stop returning that ID.
            #
            # Keeping the dictionary bounded is important.

            if len(tracks) > 100:

                # Keep the most recently used IDs.
                recent_ids = list(tracks.keys())[-50:]

                tracks = {
                    tid: tracks[tid]
                    for tid in recent_ids
                }


            # =================================================
            # COUNTER PANEL
            # =================================================

            panel_top = frame_height - 125

            cv2.rectangle(
                frame,
                (10, panel_top),
                (300, frame_height - 10),
                (0, 0, 0),
                -1
            )

            cv2.putText(
                frame,
                f"ENTRY  : {entry_count}",
                (20, panel_top + 30),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.65,
                (0, 255, 0),
                2
            )

            cv2.putText(
                frame,
                f"EXIT   : {exit_count}",
                (20, panel_top + 65),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.65,
                (0, 0, 255),
                2
            )

            cv2.putText(
                frame,
                f"INSIDE : {passenger_count}",
                (20, panel_top + 100),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.65,
                (255, 255, 255),
                2
            )


            # =================================================
            # CONTROLS
            # =================================================

            cv2.putText(
                frame,
                "L1: W/S/A/D  Z/X",
                (350, frame_height - 90),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.45,
                (255, 255, 255),
                1
            )

            cv2.putText(
                frame,
                "L2: I/K/J/L  U/O",
                (350, frame_height - 65),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.45,
                (255, 255, 255),
                1
            )

            cv2.putText(
                frame,
                "R=RESET  ESC=QUIT",
                (350, frame_height - 40),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.45,
                (255, 255, 255),
                1
            )


            # =================================================
            # SHOW
            # =================================================

            cv2.imshow(
                "Smart Campus Bus - YOLO ByteTrack",
                frame
            )


            # =================================================
            # KEYBOARD
            # =================================================

            key = cv2.waitKey(1) & 0xFF


            # ------------------------------------------------
            # ESC
            # ------------------------------------------------

            if key == 27:

                raise KeyboardInterrupt


            # ------------------------------------------------
            # LINE 1
            # ------------------------------------------------

            elif key == ord("w"):

                LINE1_Y -= MOVE_STEP

            elif key == ord("s"):

                LINE1_Y += MOVE_STEP

            elif key == ord("a"):

                LINE1_X -= MOVE_STEP

            elif key == ord("d"):

                LINE1_X += MOVE_STEP


            # ------------------------------------------------
            # LINE 1 ROTATION
            # ------------------------------------------------

            elif key == ord("z"):

                LINE1_ANGLE -= ROTATE_STEP

            elif key == ord("x"):

                LINE1_ANGLE += ROTATE_STEP


            # ------------------------------------------------
            # LINE 2
            # ------------------------------------------------

            elif key == ord("i"):

                LINE2_Y -= MOVE_STEP

            elif key == ord("k"):

                LINE2_Y += MOVE_STEP

            elif key == ord("j"):

                LINE2_X -= MOVE_STEP

            elif key == ord("l"):

                LINE2_X += MOVE_STEP


            # ------------------------------------------------
            # LINE 2 ROTATION
            # ------------------------------------------------

            elif key == ord("u"):

                LINE2_ANGLE -= ROTATE_STEP

            elif key == ord("o"):

                LINE2_ANGLE += ROTATE_STEP


            # ------------------------------------------------
            # RESET
            # ------------------------------------------------

            elif key == ord("r"):

                entry_count = 0
                exit_count = 0
                passenger_count = 0

                tracks.clear()

                print(
                    "🔄 Counter reset."
                )


except KeyboardInterrupt:

    print("\nStopping...")


finally:

    response.close()

    cv2.destroyAllWindows()

    print("Passenger counter stopped.")
