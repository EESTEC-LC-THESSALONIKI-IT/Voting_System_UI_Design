"""
Bulk-create events via POST /api/events (requires a MODERATOR or ADMIN login, since 2026-12).
Edit the EVENTS list below, or replace it with a CSV loader.
"""
import argparse

import requests

from vms_api import BASE_URL, auth_headers, login

EVENTS = [
    {
        "title": "General Assembly",
        "description": "Quarterly GA meeting",
        "startTime": "2026-08-20T18:00:00",
        "endTime": "2026-08-20T20:00:00",
        "hostingLC": "AUTH",
        # ADVANCED_SKILLS_WORKSHOP (shown as "Soft Skills Workshop") | CONGRESS | EXCHANGE | HOBOM | IMW | LRM
        # | OPERATIONAL | SUBOM | WIBOM | WORKSHOP
        "type": "OPERATIONAL",
    },
]


def create_event(event, token):
    resp = requests.post(f"{BASE_URL}/events", json=event, headers=auth_headers(token))
    return resp


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--username")
    parser.add_argument("--password")
    args = parser.parse_args()

    token = login(args.username, args.password)

    for event in EVENTS:
        resp = create_event(event, token)
        if resp.ok:
            print(f"OK   {event['title']}: id={resp.json().get('id')}")
        else:
            print(f"FAIL {event['title']} ({resp.status_code}): {resp.text}")


if __name__ == "__main__":
    main()
