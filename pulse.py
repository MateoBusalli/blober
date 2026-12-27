#!/usr/bin/env python3
"""L'état du PC, pour Pulse.qml. Une ligne à chaque changement : « battery CHARGE ÉTAT », « temp DEGRÉS », « camera 0|1 ».

Ne fait que lire /sys et /proc : la caméra n'est jamais ouverte, on regarde seulement si un programme s'en sert.
"""
import glob, os, sys, time


def read(path, default=""):
    try:
        with open(path) as f:
            return f.read().strip()
    except OSError:
        return default


def battery():
    for d in sorted(glob.glob("/sys/class/power_supply/*")):
        if read(d + "/type") == "Battery" and read(d + "/scope") != "Device":      # pas celle d'une souris
            return f"{read(d + '/capacity', '100')} {read(d + '/status', 'Unknown').replace(' ', '')}"
    return "100 None"


def sensor():
    for d in glob.glob("/sys/class/hwmon/hwmon*"):
        if read(d + "/name") in ("coretemp", "k10temp", "zenpower"):
            return d + "/temp1_input"
    for d in glob.glob("/sys/class/thermal/thermal_zone*"):
        if "pkg" in read(d + "/type"):
            return d + "/temp"
    return ""


def openers():
    return sum(int(read(f"/sys/module/{m}/refcnt", "0") or 0) for m in ("uvcvideo", "v4l2loopback"))


def watched():
    """Un programme de l'utilisateur a-t-il une caméra ouverte ?"""
    for d in os.listdir("/proc"):
        if not d.isdigit():
            continue
        try:
            for fd in os.scandir(f"/proc/{d}/fd"):
                if os.readlink(fd.path).startswith("/dev/video") and read(f"/proc/{d}/comm") != "wireplumber":
                    return True
        except OSError:
            continue
    return False


def main():
    parent, was, heat, probe, calm = os.getppid(), {}, 0, sensor(), None

    def say(key, value):
        if was.get(key) != value:
            was[key] = value
            print(key, value, flush=True)

    while os.getppid() == parent:
        say("battery", battery())
        t = int(read(probe, "0") or 0) / 1000 if probe else 0
        heat = t if not heat else heat + (t - heat) * 0.1                          # moyenne sur une demi-minute : un pic ne compte pas
        say("temp", round(heat / 2) * 2)
        n = openers()
        if n != calm:                                                              # la recherche complète, seulement si quelque chose a changé
            on = watched()
            say("camera", int(on))
            calm = None if on else n
        time.sleep(3)


try:
    main()
except (BrokenPipeError, KeyboardInterrupt):
    sys.exit(0)
