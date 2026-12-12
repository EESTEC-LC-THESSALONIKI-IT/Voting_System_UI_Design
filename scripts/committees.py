#!/usr/bin/env python3
"""Manage committees and committee memberships in VMS.

Logs in as a moderator or admin (--admin-user, password prompted or
$VMS_ADMIN_PASSWORD), then runs one command:

    list                                   committees and who is in each
    add-committee NAME --mandate TEXT      create a committee
    add-member USERNAME COMMITTEE          put a user in a committee
              [--role TITLE] [--start YYYY-MM-DD] [--end YYYY-MM-DD]
    remove-member USERNAME COMMITTEE       take a user out of a committee

Examples (on the VM):
    ./committees.py --admin-user admin list
    ./committees.py --admin-user admin add-committee IT --mandate "Website and IT infrastructure"
    ./committees.py --admin-user admin add-member mpapadopoulou IT --role Coordinator
    ./committees.py --admin-user admin remove-member mpapadopoulou IT

Committee names are matched case-insensitively. Only the standard library is used.
"""
import argparse
import datetime
import getpass
import json
import os
import sys
import urllib.error
import urllib.parse
import urllib.request


class ApiError(Exception):
    pass


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description="Manage VMS committees and memberships")
    p.add_argument("--admin-user", default=os.environ.get("VMS_ADMIN_USER"),
                   help="Moderator/admin username to log in with (default: $VMS_ADMIN_USER)")
    p.add_argument("--url", default=os.environ.get("VMS_URL", "http://localhost:8081"),
                   help="Backend base URL without /api (default: $VMS_URL or http://localhost:8081)")
    sub = p.add_subparsers(dest="command", required=True)

    sub.add_parser("list", help="show committees and their members")

    c = sub.add_parser("add-committee", help="create a committee")
    c.add_argument("name")
    c.add_argument("--mandate", required=True, help="short description of the committee")

    m = sub.add_parser("add-member", help="put a user in a committee")
    m.add_argument("username")
    m.add_argument("committee")
    m.add_argument("--role", default="Member", help='role title, e.g. Coordinator (default: "Member")')
    m.add_argument("--start", default=datetime.date.today().isoformat(),
                   help="start date YYYY-MM-DD (default: today)")
    m.add_argument("--end", help="end date YYYY-MM-DD (optional)")

    r = sub.add_parser("remove-member", help="take a user out of a committee")
    r.add_argument("username")
    r.add_argument("committee")

    args = p.parse_args()
    if not args.admin_user:
        p.error("--admin-user is required (or set VMS_ADMIN_USER)")
    for field in ("start", "end"):
        value = getattr(args, field, None)
        if value:
            try:
                datetime.date.fromisoformat(value)
            except ValueError:
                p.error(f"--{field} must be YYYY-MM-DD, got {value!r}")
    return args


def call(method: str, url: str, body=None, token=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            text = resp.read().decode("utf-8")
    except urllib.error.HTTPError as e:
        raise ApiError(f"HTTP {e.code}: {e.read().decode('utf-8', 'replace')}")
    except urllib.error.URLError as e:
        raise ApiError(f"Connection failed ({url}): {e.reason}")
    try:
        return json.loads(text) if text else None
    except json.JSONDecodeError:
        return text  # plain-text answers such as "Membership removed successfully."


def login(api: str, username: str) -> str:
    password = os.environ.get("VMS_ADMIN_PASSWORD") or getpass.getpass(f"Password for {username}: ")
    result = call("POST", f"{api}/auth/login", {"username": username, "password": password})
    if result.get("role") not in ("ADMIN", "MODERATOR"):
        raise ApiError(f"{username} is not a moderator or admin (role {result.get('role')})")
    return result["token"]


def find_committee(api: str, token: str, name: str) -> dict:
    committees = call("GET", f"{api}/committees", token=token) or []
    for c in committees:
        if c.get("committeeName", "").lower() == name.lower():
            return c
    names = ", ".join(c.get("committeeName", "?") for c in committees) or "none yet"
    raise ApiError(f"No committee named {name!r}. Existing: {names}")


def committee_id(c: dict) -> int:
    # The entity field is committee_id; accept "id" too in case the JSON changes
    return c.get("committee_id", c.get("id"))


def find_user(api: str, token: str, username: str) -> dict:
    try:
        return call("GET", f"{api}/users/user/username/{urllib.parse.quote(username)}", token=token)
    except ApiError as e:
        raise ApiError(f"No user {username!r} ({e})")


def memberships(api: str, token: str) -> list:
    return call("GET", f"{api}/memberships/summary", token=token) or []


def cmd_list(api: str, token: str) -> None:
    committees = call("GET", f"{api}/committees/summary", token=token) or []
    members = memberships(api, token)
    if not committees:
        print("No committees yet. Create one with: add-committee NAME --mandate TEXT")
        return
    for c in sorted(committees, key=lambda c: c["committeeName"].lower()):
        inside = [m for m in members if m.get("committeeName") == c["committeeName"]]
        print(f"\n{c['committeeName']} ({len(inside)}) - {c.get('mandate', '')}")
        for m in sorted(inside, key=lambda m: m["username"]):
            print(f"    {m['username']:<20} {m.get('roleTitle') or '':<20} since {str(m.get('startDate'))[:10]}")


def cmd_add_committee(api: str, token: str, name: str, mandate: str) -> None:
    existing = call("GET", f"{api}/committees/summary", token=token) or []
    if any(c["committeeName"].lower() == name.lower() for c in existing):
        raise ApiError(f"Committee {name!r} already exists")
    call("POST", f"{api}/committees", {"committeeName": name, "mandate": mandate}, token)
    print(f"OK: created committee {name}")


def cmd_add_member(api: str, token: str, args: argparse.Namespace) -> None:
    user = find_user(api, token, args.username)
    committee = find_committee(api, token, args.committee)
    name = committee["committeeName"]
    if any(m["username"] == user["username"] and m["committeeName"] == name
           for m in memberships(api, token)):
        raise ApiError(f"{user['username']} is already in {name}")
    body = {
        "userId": user["id"],
        "committeeId": committee_id(committee),
        "roleTitle": args.role,
        "startDate": args.start,
    }
    if args.end:
        body["endDate"] = args.end
    call("POST", f"{api}/memberships", body, token)
    print(f"OK: {user['username']} added to {name} as {args.role}")


def cmd_remove_member(api: str, token: str, username: str, committee: str) -> None:
    found = [m for m in memberships(api, token)
             if m["username"] == username and m["committeeName"].lower() == committee.lower()]
    if not found:
        raise ApiError(f"{username} is not in a committee named {committee!r}")
    for m in found:
        call("DELETE", f"{api}/memberships/{m['id']}", token=token)
    print(f"OK: {username} removed from {found[0]['committeeName']}")


def main() -> int:
    args = parse_args()
    api = args.url.rstrip("/") + "/api"
    try:
        token = login(api, args.admin_user)
        if args.command == "list":
            cmd_list(api, token)
        elif args.command == "add-committee":
            cmd_add_committee(api, token, args.name, args.mandate)
        elif args.command == "add-member":
            cmd_add_member(api, token, args)
        elif args.command == "remove-member":
            cmd_remove_member(api, token, args.username, args.committee)
    except ApiError as e:
        print(f"Error: {e}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
