"""Helpers for driving the Android emulator with adb, shared by the device tests."""
import re
import subprocess
import time
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone

PKG = "com.coherent17.pillpal"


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
            # A slow emulator can make the system's own apps freeze; answering "Wait" is what a person would do.
            if any("isn't responding" in label for label, _, _ in nodes):
                waiting = [b for label, _, b in nodes if label.strip() == "Wait"]
                if waiting:
                    shell(f"input tap {(waiting[0][0] + waiting[0][2]) // 2} {(waiting[0][1] + waiting[0][3]) // 2}")
                    time.sleep(3)
                    continue
            return nodes
        time.sleep(2)
    raise RuntimeError("could not read the screen")


def plain(text):
    """Icon glyphs live in a private-use range that GitHub's log writer cannot encode, so they are dropped."""
    return "".join(c for c in text if not (0xD800 <= ord(c) <= 0xF8FF or ord(c) > 0xFFFF))


def visible(limit=900):
    return plain(" | ".join(label for label, _, _ in screen() if label))[-limit:]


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
    def form_open():
        return any(cls.endswith("EditText") for _, cls, _ in screen())

    for attempt in range(3):
        if form_open():
            break
        try:
            if first:
                tap("新增第一種藥")
            else:
                tap("我的藥")
                swipe(False)
                swipe(False)
                tap("新增藥品")
        except RuntimeError:
            # The button may have moved because something appeared above it; look again.
            time.sleep(3)
            continue
        # A system pop-up on a slow emulator can swallow the tap, so check that the form really opened.
        time.sleep(1)
        if form_open():
            break
    fill(lambda label: True, name)  # the name is the first field
    # Newer versions keep the times on their own tab; older ones show everything on one page.
    tap("時間", optional=True)
    fill(lambda label: re.search(r"\d\d:\d\d", label) and "例如" not in label, at)
    tap("儲存")
    # The form closes when the medicine is saved; if it does not, say what the screen shows (the end has any error).
    for _ in range(8):
        time.sleep(1.5)
        if not any(cls.endswith("EditText") for _, cls, _ in screen()):
            return
    raise RuntimeError("the form did not close after Save. Screen (end): " + visible(1200))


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
