#!/usr/bin/env python3
"""Throws thousands of random taps and swipes at the app and checks that it neither crashes nor hangs.

Expects new.apk in the working directory and one running emulator.
"""
import subprocess
import sys

from device_lib import *  # noqa: F401,F403
from device_lib import PKG, adb, launch, plain, screen, shell, time


def main():
    adb("root")
    adb("wait-for-device")
    time.sleep(40)
    screen()
    for scale in ("window_animation_scale", "transition_animation_scale", "animator_duration_scale"):
        shell(f"settings put global {scale} 0")
    adb("install", "new.apk", check=True)
    launch()
    shell("logcat -c")
    results = []
    for seed in (11, 12):
        out = adb("shell", f"monkey -p {PKG} --throttle 100 -s {seed} -v 1500", timeout=1500)
        finished = "Monkey finished" in out
        problems = [l for l in out.splitlines() if "// CRASH" in l or "// NOT RESPONDING" in l or "ANR in" in l]
        results.append((f"seed {seed}: 1500 random events", finished and not problems, plain(" ".join(problems)[:300] or out.strip()[-200:])))
    crashes = [l for l in adb("logcat", "-d", "-b", "crash").splitlines() if PKG in l or "FATAL" in l]
    results.append(("no crash was logged", not crashes, plain(" ".join(crashes)[:300])))
    alive = bool(shell(f"pidof {PKG}").strip())
    results.append(("the app is still running", alive, ""))
    summary = "\n".join(f"{'PASS' if ok else 'FAIL'} | {name} | {detail}" for name, ok, detail in results)
    print(summary)
    level = "notice" if all(ok for _, ok, _ in results) else "error"
    print(f"::{level} title=Random input test::" + plain(summary).replace("%", "%25").replace("\r", "").replace("\n", "%0A"))
    sys.exit(0 if level == "notice" else 1)


main()
