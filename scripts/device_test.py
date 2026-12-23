#!/usr/bin/env python3
"""Drives the Android app on an emulator, the way a user would.

Expects old.apk (published) and new.apk (built from this source) in the working directory and one running emulator. Reminders are
waited for in real time, so a run takes about 50 minutes.
"""
import sys
from datetime import datetime, timedelta, timezone

from device_lib import *  # noqa: F401,F403
from device_lib import PKG, plain, adb, add_medicine, background, device_now, find, launch, posted, screen, shell, swipe, tap, time, visible, wait_for
# A medicine reminder later than this counts as a failure.
LATE = timedelta(minutes=3)
results = []


def check(name, passed, detail=""):
    results.append((name, passed, detail))
    print(plain(f"{'PASS' if passed else 'FAIL'} {name} {detail}"), flush=True)
    shell(f"screencap -p /sdcard/shot{len(results)}.png")
    adb("pull", f"/sdcard/shot{len(results)}.png", f"shots/{len(results):02d}.png")


def run():
    adb("root")
    adb("wait-for-device")
    # Let the freshly started emulator settle, and clear any "not responding" pop-up of its own.
    time.sleep(40)
    screen()
    # Still pictures let the screen reader work, and local time near 10:00 avoids midnight.
    for scale in ("window_animation_scale", "transition_animation_scale", "animator_duration_scale"):
        shell(f"settings put global {scale} 0")
    offset = (10 - datetime.now(timezone.utc).hour + 12) % 24 - 12
    shell(f"setprop persist.sys.timezone Etc/GMT{-offset:+d}")
    time.sleep(3)

    adb("install", "old.apk", check=True)
    launch()
    add_medicine("OldPill", "23:00", first=True)
    tap("今天")
    swipe(False)
    tap("開啟提醒")
    tap("Allow", optional=True)
    time.sleep(3)
    check("the published app installs and saves a medicine", find(lambda label, _: "OldPill" in label) is not None)
    background()

    out = adb("install", "-r", "new.apk")
    check("the new build installs over it", "Success" in out, out.strip()[-200:])
    # The system drops alarms when an app is replaced unless the app restores them by itself.
    check("reminders survive the update without opening the app", shell("dumpsys alarm").count(PKG) > 0, f"mentions={shell('dumpsys alarm').count(PKG)}")
    launch()
    check("the medicine survives the upgrade", find(lambda label, _: "OldPill" in label) is not None, visible()[:300])

    first = (device_now() + timedelta(minutes=8)).replace(second=0)
    second = first + timedelta(minutes=2)
    add_medicine("PillAlpha", f"{first:%H:%M}")
    add_medicine("PillBravo", f"{first:%H:%M}")
    add_medicine("PillCharlie", f"{second:%H:%M}")
    tap("今天")
    time.sleep(10)
    alarms = shell("dumpsys alarm").count(PKG)
    check("alarms are registered", alarms > 0 and device_now() < first, f"mentions={alarms} now={device_now():%H:%M} due={first:%H:%M}")
    background()

    note, when = wait_for(lambda n: "該吃藥了" in n and "PillAlpha" in n, first + timedelta(minutes=12))
    check("reminder arrives with the app closed and lists both medicines",
          bool(note) and "PillBravo" in note and when <= first + LATE, f"due {first:%H:%M}, seen {when:%H:%M:%S}: {note or posted()}")

    note, when = wait_for(lambda n: "該吃藥了" in n and "PillCharlie" in n, second + timedelta(minutes=12))
    check("second reminder arrives on time", bool(note) and when <= second + LATE, f"due {second:%H:%M}, seen {when:%H:%M:%S}: {note or posted()}")
    launch()
    tap("今天")
    swipe(False)
    swipe(False)
    tap("我吃了", below="PillCharlie")
    time.sleep(8)
    background()

    follow = first + timedelta(minutes=30)
    note, when = wait_for(lambda n: "還沒記錄" in n and "PillAlpha" in n, follow + timedelta(minutes=12))
    check("follow-up arrives on time for the unmarked dose", bool(note) and when <= follow + LATE, f"due {follow:%H:%M}, seen {when:%H:%M:%S}: {note or posted()}")
    while device_now() < second + timedelta(minutes=42):
        time.sleep(30)
    wrong = [n for n in posted() if "還沒記錄" in n and "PillCharlie" in n]
    check("no follow-up for the dose that was marked", not wrong, str(wrong))

    launch()
    tap("設定")
    tap("提醒", optional=True)  # the voice recorder is on the reminders tab in newer versions
    tap("開始錄音")
    tap("While using the app", optional=True)
    if find(lambda label, _: "錄音中" in label, scrolls=2) is None:
        tap("開始錄音", optional=True)
    time.sleep(4)
    tap("錄音中", exact=False)
    time.sleep(3)
    files = shell(f"ls -l /data/data/{PKG}/files/voice")
    check("a family message can be recorded", ".m4a" in files, files.strip()[-200:])
    tap("試聽")
    time.sleep(5)
    check("playing it does not crash", bool(shell(f"pidof {PKG}").strip()))
    background()

    adb("reboot")
    adb("wait-for-device", timeout=300)
    for _ in range(60):
        if shell("getprop sys.boot_completed").strip() == "1":
            break
        time.sleep(5)
    time.sleep(60)
    alarms = shell("dumpsys alarm").count(PKG)
    check("alarms are still registered after a restart, without opening the app", alarms > 0, f"mentions={alarms}")

    # Thousands of random taps, swipes and key presses, to shake out crashes no script would think of.
    shell("logcat -c")
    launch()
    out = adb("shell", f"monkey -p {PKG} --throttle 120 --ignore-security-exceptions --pct-syskeys 0 --pct-appswitch 0 -s 7 3000", timeout=1500)
    check("3000 random taps and swipes do not crash or hang the app", "Monkey finished" in out and "CRASH" not in out and "ANR" not in out, out.strip()[-250:])


def main():
    subprocess.run(["mkdir", "-p", "shots"], check=True)
    try:
        run()
    except Exception as error:  # report how far it got
        check("the test ran to the end", False, str(error)[:900])
    crashes = [line for line in adb("logcat", "-d", "-b", "crash").splitlines() if PKG in line or 'FATAL' in line]
    check("no crash was logged", not crashes, " ".join(crashes)[:300])
    summary = "\n".join(f"{'PASS' if ok else 'FAIL'} | {name} | {detail}" for name, ok, detail in results)
    # An annotation can be read from the run's web page without signing in.
    level = "notice" if all(ok for _, ok, _ in results) else "error"
    print(plain(f"::{level} title=Device test::" + summary.replace("%", "%25").replace("\r", "").replace("\n", "%0A")))
    sys.exit(0 if level == "notice" else 1)


main()
