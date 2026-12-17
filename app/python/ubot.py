"""Ubot for Python - control the Ubot robot (or the 3D simulator) from Python.

    from ubot import *

    say("Hello!")
    forward(60, 2)          # speed 0-100, seconds
    turn_left(50, 0.5)
    if distance() < 20:
        beep(1000, 200)

Every command waits until the robot has done it, just like the blocks.
Made by UniMind Robotics for Ubot Blocks.
"""
import json as _json
import sys as _sys
import time as _time

import _ubot_bridge

__all__ = [
    # movement
    "forward", "backward", "turn_left", "turn_right", "stop", "drive",
    # robot arm
    "servo", "gripper", "open_gripper", "close_gripper", "glide",
    # sensors
    "distance", "wait_until_closer_than",
    # control
    "wait",
    # light and sound
    "led_on", "led_off", "beep",
    # music
    "play_note", "rest", "play_melody", "set_tempo", "play_sound",
    # say (speech bubble on the screen)
    "say", "show",
    # pen (3D simulator)
    "pen_down", "pen_up", "set_pen_colour", "set_pen_color", "set_pen_size", "clear_drawing",
    # AI camera
    "camera_on", "camera_off", "face_seen", "face_is", "number_of_faces",
    "colour_seen", "color_seen", "colour_is", "color_is", "motion",
]


class UbotError(Exception):
    """A problem talking to Ubot (for example the robot did not answer)."""


def _caller_line():
    # line of the student's program that called the command (for highlighting)
    frame = _sys._getframe(2)
    while frame is not None:
        if frame.f_code.co_filename == "<ubot-program>":
            return frame.f_lineno
        frame = frame.f_back
    return 0


def _call(name, *args):
    reply = _ubot_bridge.call(name, _json.dumps(list(args)), _caller_line())
    data = _json.loads(reply)
    if data.get("stopped"):
        raise KeyboardInterrupt("Program stopped")
    if "error" in data:
        raise UbotError(data["error"])
    return data.get("value")


def _number(value, name):
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise TypeError(f"{name} must be a number, not {type(value).__name__} ({value!r})")
    return value


# ── Movement ─────────────────────────────────────────────────────────────────
def forward(speed=60, seconds=1):
    """Drive forward at a speed (0-100) for some seconds, then stop."""
    _call("move", "forward", _number(speed, "speed"), _number(seconds, "seconds"))


def backward(speed=60, seconds=1):
    """Drive backward at a speed (0-100) for some seconds, then stop."""
    _call("move", "backward", _number(speed, "speed"), _number(seconds, "seconds"))


def turn_left(speed=50, seconds=0.5):
    """Turn left on the spot."""
    _call("move", "left", _number(speed, "speed"), _number(seconds, "seconds"))


def turn_right(speed=50, seconds=0.5):
    """Turn right on the spot."""
    _call("move", "right", _number(speed, "speed"), _number(seconds, "seconds"))


def drive(left, right):
    """Set the left and right wheel speeds (-100..100) and keep driving. Use stop() to stop."""
    _call("drive", _number(left, "left"), _number(right, "right"))


def stop():
    """Stop both motors."""
    _call("stop")


# ── Robot arm ────────────────────────────────────────────────────────────────
def servo(joint, angle):
    """Move "base", "shoulder" or "elbow" to an angle (0-180) at full speed."""
    _call("servo", str(joint), _number(angle, "angle"))


def gripper(angle):
    """Set the gripper: 0 = open, 90 = closed."""
    _call("servo", "gripper", _number(angle, "angle"))


def open_gripper():
    _call("servo", "gripper", 0)


def close_gripper():
    _call("servo", "gripper", 90)


def glide(joint, angle, speed=30, wait=True):
    """Move a joint smoothly. speed 1-100 (%). wait=False moves it while the program goes on."""
    _call("glide", str(joint), _number(angle, "angle"), _number(speed, "speed"), bool(wait))


# ── Sensors ──────────────────────────────────────────────────────────────────
def distance():
    """Distance to the nearest thing in front of Ubot, in cm (999 = nothing in range)."""
    return _call("distance")


def wait_until_closer_than(cm):
    """Wait until something is closer than this many cm."""
    _call("wait_distance", _number(cm, "cm"))


# ── Control ──────────────────────────────────────────────────────────────────
def wait(seconds):
    """Pause the program."""
    _call("wait", _number(seconds, "seconds"))


# time.sleep() works too (it uses wait())
_time.sleep = lambda seconds: wait(seconds)


# ── Light and sound ──────────────────────────────────────────────────────────
def led_on():
    _call("led", True)


def led_off():
    _call("led", False)


def beep(frequency=1000, ms=200):
    """Beep on Ubot's buzzer (frequency in Hz, length in milliseconds)."""
    _call("beep", _number(frequency, "frequency"), _number(ms, "ms"))


# ── Music ────────────────────────────────────────────────────────────────────
def play_note(note="C5", beats=1):
    """Play a note like "C5" or "A4" on the buzzer."""
    _call("note", str(note), _number(beats, "beats"))


def rest(beats=1):
    _call("rest", _number(beats, "beats"))


def play_melody(name="birthday"):
    """Melodies: birthday, twinkle, ode, jingle, victory, startup, uhoh, siren."""
    _call("melody", str(name))


def set_tempo(bpm=120):
    _call("tempo", _number(bpm, "bpm"))


def play_sound(name="cheer"):
    """Sounds on the computer: cheer, tada, laser, boing, pop, drum, robot, uhoh."""
    _call("sound", str(name))


# ── Say: speech bubble on the screen (Ubot has a buzzer, no voice) ───────────
def say(text):
    """Ubot shows the text in a speech bubble on the screen (the program waits while you read it)."""
    _call("say", _text(text))


def show(text, seconds=2):
    """Show a speech bubble for some seconds."""
    _call("show", _text(text), _number(seconds, "seconds"))


def set_voice(name=None):
    """Ubot has no voice (the robot has a buzzer), so this does nothing. Kept for older programs."""


def _text(value):
    if isinstance(value, float):
        return str(round(value, 1))
    if isinstance(value, bool):
        return "yes" if value else "no"
    return str(value)


# ── Pen (3D simulator) ───────────────────────────────────────────────────────
def pen_down():
    _call("pen", "down")


def pen_up():
    _call("pen", "up")


def set_pen_colour(colour="blue"):
    """Colours: red, orange, yellow, green, blue, purple, pink, black."""
    _call("pen", "colour", str(colour))


set_pen_color = set_pen_colour


def set_pen_size(size=4):
    _call("pen", "size", _number(size, "size"))


def clear_drawing():
    _call("pen", "clear")


# ── AI Camera (the computer's camera) ────────────────────────────────────────
def camera_on():
    _call("camera", "on")


def camera_off():
    _call("camera", "off")


def face_seen():
    """True when the camera sees a face."""
    return bool(_call("camera", "face"))


def face_is(zone):
    """True when a face is on the "left", "middle" or "right" of the picture."""
    return bool(_call("camera", "face_at", str(zone)))


def number_of_faces():
    return int(_call("camera", "faces"))


def colour_seen(colour):
    """True when the camera sees "red", "yellow", "green" or "blue"."""
    return bool(_call("camera", "colour", str(colour)))


color_seen = colour_seen


def colour_is(colour, zone):
    return bool(_call("camera", "colour_at", str(colour), str(zone)))


color_is = colour_is


def motion():
    """How much is moving in front of the camera (0-100)."""
    return int(_call("camera", "motion"))
