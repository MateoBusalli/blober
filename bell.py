#!/usr/bin/env python3
"""Une ligne « mail » à chaque nouvelle notification, pour Bell.qml.

Le texte des notifications n'est ni gardé ni transmis : seuls le nom du programme et le numéro remplacé sont regardés, puis oubliés.
"""
import ctypes, os, re, select, shutil, signal, subprocess, sys

SKIP = re.compile(rb"volume|bright|osd|wob|spotify|playerctl|music|screenshot|hyprshot|grim|blober", re.I)      # réglages, morceaux, captures : pas du courrier
RULE = "type='method_call',interface='org.freedesktop.Notifications',member='Notify'"


def main():
    tool = shutil.which("dbus-monitor") or "/run/current-system/sw/bin/dbus-monitor"
    if not os.path.exists(tool):
        return
    parent = os.getppid()
    child = subprocess.Popen([tool, "--session", RULE], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, preexec_fn=lambda: ctypes.CDLL(None).prctl(1, signal.SIGKILL))      # meurt avec nous
    fd, rest, step, app = child.stdout.fileno(), b"", 0, b""
    try:
        while os.getppid() == parent:
            if not select.select([fd], [], [], 3)[0]:
                continue
            data = os.read(fd, 65536)
            if not data:
                return
            *lines, rest = (rest + data).split(b"\n")
            for line in lines:
                if line.startswith(b"method call") and b"member=Notify" in line:
                    step = 1
                elif step == 1:
                    app, step = line, 2
                elif step == 2:
                    step = 0
                    if line.split()[-1:] == [b"0"] and not SKIP.search(app):          # pas la mise à jour d'une notification déjà là
                        print("mail", flush=True)
    finally:
        child.kill()


try:
    main()
except (BrokenPipeError, KeyboardInterrupt):
    sys.exit(0)
