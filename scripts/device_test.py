#!/usr/bin/env python3
"""Drives the Android app on an emulator, the way a user would.

Expects old.apk (published) and new.apk (built from this source) in the working directory and one running emulator. Reminders are
waited for in real time, so a run takes about 50 minutes.
"""
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone

PKG = "com.coherent17.pillpal"
# A medicine reminder later than this counts as a failure.
LATE = timedelta(minutes=3)
results = []


def adb(*args, check=False, timeout=180):
    done = subprocess.run(["adb", *args], capture_output=True, text=True, errors="replace", timeout=timeout)
    if check and done.returncode:
        raise RuntimeError(f"adb {' '.join(args)}: {done.stdout}{done.stderr}")
    return done.stdout + done.stderr


def shell(command):
    return adb("shell", command)


def screen():
    """Every labelled element on screen as (label, class, (left, top, right, bottom))."""
    for _ in range(5):
        shell("rm -f /sdcard/ui.xml; uiautomator dump /sdcard/ui.xml")
        text = adb("exec-out", "cat", "/sdcard/ui.xml")
        if text.startswith("<?xml"):
            nodes = []
            for node in ET.fromstring(text[: text.rindex(">") + 1].encode()).iter("node"):
                label = node.get("text") or node.get("content-desc") or ""
                bounds = tuple(map(int, re.findall(r"\d+", node.get("bounds"))))
                nodes.append((label, node.get("class"), bounds))
            return nodes
        time.sleep(2)
    raise RuntimeError("could not read the screen")


def visible():
    return " | ".join(label for label, _, _ in screen() if label)[:900]


def swipe(up=True):
    shell("input swipe 540 1500 540 800 400" if up else "input swipe 540 800 540 1500 400")
    time.sleep(1)


def find(match, below=None, scrolls=8):
    """The first element satisfying match(label, class), scrolling down to reach it."""
    for direction in (True, False):
        for _ in range(scrolls):
            nodes = screen()
            top = -1
            if below:
                anchors = [b for label, _, b in nodes if below in label]
                top = anchors[0][1] if anchors else None
            if top is not None:
                found = [b for label, cls, b in nodes if match(label, cls) and b[1] > top and b[3] - b[1] > 20]
                if found:
                    return min(found, key=lambda b: b[1])
            swipe(direction)
    return None


def tap_bounds(bounds):
    shell(f"input tap {(bounds[0] + bounds[2]) // 2} {(bounds[1] + bounds[3]) // 2}")
    time.sleep(1.5)


def tap(text, below=None, exact=True, optional=False):
    bounds = find(lambda label, _: label.strip() == text if exact else text in label, below, scrolls=2 if optional else 8)
    if not bounds:
        if optional:
            return False
        raise RuntimeError(f"'{text}' not found. On screen: {visible()}")
    tap_bounds(bounds)
    return True


def hide_keyboard():
    if "mInputShown=true" in shell("dumpsys input_method"):
        shell("input keyevent 4")
        time.sleep(1)


def fill(match, value):
    bounds = find(lambda label, cls: cls.endswith("EditText") and match(label))
    if not bounds:
        raise RuntimeError(f"no field for {value}. On screen: {visible()}")
    tap_bounds(bounds)
    shell("input keyevent 123; " + "input keyevent " + " ".join(["67"] * 24))
    shell(f"input text '{value}'")
    time.sleep(1)
    hide_keyboard()


def device_now():
    return datetime.strptime(shell("date '+%Y-%m-%d %H:%M:%S'").strip(), "%Y-%m-%d %H:%M:%S")


def launch():
    shell(f"monkey -p {PKG} -c android.intent.category.LAUNCHER 1")
    time.sleep(8)


def background():
    # Not force-stop, which would cancel alarms; this is what happens when a user leaves the app.
    shell("input keyevent 3")
    time.sleep(2)
    shell(f"am kill {PKG}")


def add_medicine(name, at, first=False):
    if first:
        tap("新增第一種藥")
    else:
        tap("我的藥")
        swipe(False)
        swipe(False)
        tap("新增藥品")
    fill(lambda label: True, name)  # the name is the first field
    fill(lambda label: re.search(r"\d\d:\d\d", label) and "例如" not in label, at)
    tap("儲存")
    time.sleep(2)


def posted():
    """The text of every notification PillPal is currently showing."""
    dump = shell("dumpsys notification --noredact")
    found = []
    for record in dump.split("NotificationRecord(")[1:]:
        if PKG not in record.split("\n")[0]:
            continue
        title = re.search(r"android\.title=\w+ \((.*)\)", record)
        body = re.search(r"android\.(?:bigText|text)=\w+ \((.*)\)", record)
        found.append(f"{title.group(1) if title else ''} :: {body.group(1) if body else ''}")
    return sorted(set(found))


def wait_for(predicate, until):
    while True:
        match = [n for n in posted() if predicate(n)]
        if match:
            return match[0], device_now()
        if device_now() >= until:
            return None, device_now()
        time.sleep(20)


def check(name, passed, detail=""):
    results.append((name, passed, detail))
    print(f"{'PASS' if passed else 'FAIL'} {name} {detail}", flush=True)
    shell(f"screencap -p /sdcard/shot{len(results)}.png")
    adb("pull", f"/sdcard/shot{len(results)}.png", f"shots/{len(results):02d}.png")


def run():
    adb("root")
    adb("wait-for-device")
    time.sleep(5)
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
    print(f"::{level} title=Device test::" + summary.replace("%", "%25").replace("\r", "").replace("\n", "%0A"))
    sys.exit(0 if level == "notice" else 1)


main()
