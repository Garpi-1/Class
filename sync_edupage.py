#!/usr/bin/env python3
"""Fetch the current EduPage week for class 12D and publish it to Supabase."""
import json
import os
import sys
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import requests

EDUPAGE_URL = "https://mgm.edupage.org/timetable/server/currenttt.js?__func=curentttGetData"
CLASS_ID = "-57"
TIMEZONE = ZoneInfo("Europe/Tallinn")
DB_FILE = Path(__file__).with_name("edupage_maindbi.json")
SUPABASE_URL = os.environ["SUPABASE_URL"].rstrip("/")
SUPABASE_SERVICE_ROLE_KEY = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
SUPABASE_ROW_ID = "12d"


def current_week():
    today = datetime.now(TIMEZONE).date()
    monday = today - timedelta(days=today.weekday())
    sunday = monday + timedelta(days=6)
    return monday, sunday


def dictionaries():
    raw = json.loads(DB_FILE.read_text(encoding="utf-8"))
    tables = {table["id"]: table.get("data_rows", []) for table in raw["r"]["tables"]}
    result = {}
    for table_name in ("subjects", "teachers", "classrooms", "periods"):
        result[table_name] = {str(row["id"]): row for row in tables.get(table_name, [])}
    return result


def display_name(row, kind):
    if not row:
        return ""
    if kind == "teachers":
        return row.get("short") or " ".join(
            part for part in (row.get("firstname", ""), row.get("lastname", "")) if part
        )
    return row.get("short") or row.get("name") or ""


def fetch_edupage(monday, sunday):
    # EduPage's browser request uses the exact protocol field names
    # "_args" and "__gsh" (not "args" / "gsh").
    payload = {
        "_args": [
            None,
            {
                "year": monday.year,
                "datefrom": monday.isoformat(),
                "dateto": sunday.isoformat(),
                "table": "classes",
                "id": CLASS_ID,
                "showColors": True,
                "showGroupsInClasses": False,
                "showOrig": True,
                "log_module": "CurrentTTView",
            },
        ],
        "__gsh": "00000000",
    }
    headers = {
        "Content-Type": "application/json; charset=UTF-8",
        "Accept": "application/json, text/javascript, */*; q=0.01",
        "Origin": "https://mgm.edupage.org",
        "Referer": "https://mgm.edupage.org/timetable/",
        "User-Agent": "Mozilla/5.0 (compatible; Class12D-ScheduleBot/1.0)",
        "X-Requested-With": "XMLHttpRequest",
    }
    response = requests.post(EDUPAGE_URL, json=payload, headers=headers, timeout=30)
    print("EduPage HTTP:", response.status_code)
    print("EduPage Content-Type:", response.headers.get("Content-Type", "(missing)"))
    response.raise_for_status()

    # Some EduPage installations return JSON wrapped in a JavaScript assignment
    # or a different top-level object. Log a short, sanitized preview to identify it.
    raw_text = response.text.lstrip("\\ufeff\\r\\n\\t ")
    try:
        body = response.json()
        print("EDUPAGE RAW JSON:", json.dumps(body, ensure_ascii=False)[:3000])
    except ValueError:
        preview = raw_text[:900].replace("\\n", " ").replace("\\r", " ")
        raise RuntimeError(
            "EduPage response is not plain JSON. Response preview: " + preview
        )

    if isinstance(body, dict) and isinstance(body.get("r"), dict):
        result = body["r"]
    elif isinstance(body, dict) and isinstance(body.get("data"), dict):
        result = body["data"]
    else:
        keys = list(body.keys())[:30] if isinstance(body, dict) else type(body).__name__
        preview = json.dumps(body, ensure_ascii=False)[:900] if isinstance(body, (dict, list)) else str(body)[:900]
        raise RuntimeError(
            f"Unexpected EduPage response structure. Top-level: {keys}. "
            f"Preview: {preview}"
        )

    if "ttitems" not in result:
        keys = list(result.keys())[:30]
        preview = json.dumps(result, ensure_ascii=False)[:900]
        raise RuntimeError(
            f"EduPage response has no ttitems. Result keys: {keys}. Preview: {preview}"
        )
    return result["ttitems"]


def convert(items, maps, monday, sunday):
    days = {str(i): [] for i in range(7)}
    seen = set()
    for item in items:
        if item.get("type") != "card":
            continue
        if CLASS_ID not in [str(x) for x in item.get("classids", [])]:
            continue

        try:
            lesson_date = date.fromisoformat(item["date"])
        except (KeyError, ValueError):
            continue
        if not monday <= lesson_date <= sunday:
            continue

        subject_id = str(item.get("subjectid", ""))
        subject_row = maps["subjects"].get(subject_id)
        subject = display_name(subject_row, "subjects") or f"Предмет ({subject_id})"

        teacher_ids = [str(x) for x in item.get("teacherids", [])]
        teacher_names = [
            display_name(maps["teachers"].get(x), "teachers") for x in teacher_ids
        ]
        teacher = ", ".join(x for x in teacher_names if x)

        room_ids = [str(x) for x in item.get("classroomids", [])]
        room_names = [
            display_name(maps["classrooms"].get(x), "classrooms") for x in room_ids
        ]
        room = ", ".join(x for x in room_names if x)

        groups = [str(x).strip() for x in item.get("groupnames", []) if str(x).strip()]
        if groups:
            subject += " · " + " / ".join(dict.fromkeys(groups))

        start = str(item.get("starttime") or "")
        end = str(item.get("endtime") or "")
        if not start or not end:
            continue

        try:
            period = int(item.get("uniperiod") or 0)
        except (TypeError, ValueError):
            period = 0

        weekday = str((lesson_date.weekday() + 1) % 7)  # Sunday=0, Monday=1
        lesson = [period, subject, room, teacher, start, end]
        key = tuple(lesson)
        if key not in seen:
            days[weekday].append(lesson)
            seen.add(key)

    for day in days:
        days[day].sort(key=lambda lesson: (lesson[4], lesson[0], lesson[1]))

    if not any(days.values()):
        raise RuntimeError("No class 12D lessons found for the requested week; refusing to overwrite Supabase.")
    return days


def publish(schedule):
    endpoint = f"{SUPABASE_URL}/rest/v1/class_schedule?id=eq.{SUPABASE_ROW_ID}"
    headers = {
        "apikey": SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": f"Bearer {SUPABASE_SERVICE_ROLE_KEY}",
        "Content-Type": "application/json",
        "Prefer": "return=minimal",
    }
    response = requests.patch(
        endpoint,
        headers=headers,
        json={"schedule": schedule, "updated_at": datetime.now(TIMEZONE).isoformat()},
        timeout=30,
    )
    response.raise_for_status()


def main():
    monday, sunday = current_week()
    print(f"Syncing 12D: {monday} .. {sunday} (Europe/Tallinn)")
    maps = dictionaries()
    items = fetch_edupage(monday, sunday)
    schedule = convert(items, maps, monday, sunday)
    print("Lessons:", sum(len(day) for day in schedule.values()))
    print("Per day:", {day: len(lessons) for day, lessons in schedule.items()})
    publish(schedule)
    print("Supabase updated successfully.")


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(f"SYNC FAILED: {error}", file=sys.stderr)
        raise
