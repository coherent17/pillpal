#!/usr/bin/env python3
"""Checks that an old copy of the Android app finds the newest release, downloads it and installs it.

Expects stale.apk (built as version 0.0.1) in the working directory and one running emulator.
"""
import subprocess
import sys

from device_lib import *  # noqa: F401,F403
from device_lib import PKG, plain, adb, add_medicine, find, launch, screen, shell, tap, tap_bounds, time, visible

results = []


def check(name, passed, detail=""):
    results.append((name, passed, detail))
    print(plain(f"{'PASS' if passed else 'FAIL'} {name} {detail}"), flush=True)
    shell(f"screencap -p /sdcard/u{len(results)}.png")
    adb("pull", f"/sdcard/u{len(results)}.png", f"shots/u{len(results):02d}.png")


def version():
    out = shell(f"dumpsys package {PKG}")
    found = [line.split("=")[1].strip() for line in out.splitlines() if "versionName=" in line]
    return found[0] if found else ""


def focus():
    return shell("dumpsys window | grep -E 'mCurrentFocus|mFocusedApp'")


def run():
    adb("root")
    adb("wait-for-device")
    time.sleep(40)
    screen()
    for scale in ("window_animation_scale", "transition_animation_scale", "animator_duration_scale"):
        shell(f"settings put global {scale} 0")
    adb("install", "stale.apk", check=True)
    # Lets the app install other apps, as a person would by answering the system's question once.
    shell(f"appops set {PKG} REQUEST_INSTALL_PACKAGES allow")
    check("the old copy is installed", version() == "0.0.1", version())
    launch()
    seen = None
    for _ in range(12):
        seen = find(lambda label, _: "有新版本" in label, scrolls=1)
        if seen:
            break
        time.sleep(5)
    # Only now has the page stopped shifting, so the add button stays where it is.
    add_medicine("KeepMe", "23:00", first=True)
    tap("今天")
    check("the app announces a newer version", seen is not None, visible()[:300])

    tap("立即更新")
    opened = ""
    for _ in range(60):
        opened = focus()
        if "nstaller" in opened:
            break
        time.sleep(5)
    check("the system installer opens after the download", "nstaller" in opened, opened.strip()[-200:])

    for _ in range(40):
        if version() not in ("0.0.1", ""):
            break
        names = ["Install anyway", "Install without scanning", "Update", "Install"]
        labels = {label.strip(): bounds for label, _, bounds in screen() if label.strip() in names}
        for name in names:
            if name in labels:
                tap_bounds(labels[name])
                break
        time.sleep(4)
    now = version()
    check("the newer version gets installed", now not in ("0.0.1", ""), f"now {now}")

    launch()
    check("saved medicines are still there", find(lambda label, _: "KeepMe" in label) is not None, visible()[:300])


def main():
    subprocess.run(["mkdir", "-p", "shots"], check=True)
    try:
        run()
    except Exception as error:
        check("the test ran to the end", False, str(error)[:900])
    summary = "\n".join(f"{'PASS' if ok else 'FAIL'} | {name} | {detail}" for name, ok, detail in results)
    level = "notice" if all(ok for _, ok, _ in results) else "error"
    print(plain(f"::{level} title=Update test::" + summary.replace("%", "%25").replace("\r", "").replace("\n", "%0A")))
    sys.exit(0 if level == "notice" else 1)


main()
