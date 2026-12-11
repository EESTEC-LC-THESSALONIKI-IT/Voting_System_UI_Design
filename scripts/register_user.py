#!/usr/bin/env python3
"""Create one VMS user through POST /api/auth/register.

Since 2026-12 only a logged-in ADMIN can register users, so the script first
logs in as an admin (--admin-user, admin password prompted or $VMS_ADMIN_PASSWORD),
then registers the new user, then sets the Discord tag if one was given.

Example (on the VM):
    ./register_user.py --url http://localhost:8081 --admin-user admin \\
        --username mpapadopoulou --email maria@example.com \\
        --first-name Maria --last-name Papadopoulou --phone 6900000000 --role USER
"""
import argparse
import getpass
import json
import os
import sys
import urllib.error
import urllib.request


class ApiError(Exception):
    pass


def parse_args() -> argparse.Namespace:
    p = argparse.ArgumentParser(description="Create a VMS user (needs an admin login)")
    p.add_argument("--admin-user", default=os.environ.get("VMS_ADMIN_USER"),
                   help="Admin username to log in with (default: $VMS_ADMIN_USER)")
    p.add_argument("--username", required=True)
    p.add_argument("--email", required=True)
    p.add_argument("--first-name", required=True)
    p.add_argument("--last-name", required=True)
    p.add_argument("--phone", required=True)
    p.add_argument("--member-type", default="MEMBER", help="MEMBER | JUNIOR_MEMBER | ALUMNI")
    p.add_argument("--university", help="AUTH | PAMAK | IHU")
    p.add_argument("--discord-tag", help="set right after the user is created")
    p.add_argument("--role", required=True, help="USER | MODERATOR | ADMIN")
    p.add_argument("--password",
                   help="New user's password (WARNING: stays in shell history). Omit to be prompted.")
    p.add_argument("--url", default=os.environ.get("VMS_URL", "http://localhost:8081"),
                   help="Backend base URL without /api (default: $VMS_URL or http://localhost:8081)")
    args = p.parse_args()
    if not args.admin_user:
        p.error("--admin-user is required (or set VMS_ADMIN_USER)")
    return args


def call(method: str, url: str, body: dict, token=None) -> dict:
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    req = urllib.request.Request(url, data=json.dumps(body).encode("utf-8"),
                                 headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            text = resp.read().decode("utf-8")
            return json.loads(text) if text else {}
    except urllib.error.HTTPError as e:
        raise ApiError(f"HTTP {e.code}: {e.read().decode('utf-8', 'replace')}")
    except urllib.error.URLError as e:
        raise ApiError(f"Connection failed ({url}): {e.reason}")


def new_user_password(args: argparse.Namespace) -> str:
    # Priority: --password > $VMS_PASSWORD > prompt with confirmation
    if args.password:
        return args.password
    if os.environ.get("VMS_PASSWORD"):
        return os.environ["VMS_PASSWORD"]
    first = getpass.getpass(f"Password for new user {args.username}: ")
    second = getpass.getpass("Confirm password: ")
    if first != second:
        sys.exit("Error: passwords do not match")
    return first


def main() -> int:
    args = parse_args()
    api = args.url.rstrip("/") + "/api"

    # 1. Log in as admin
    admin_password = os.environ.get("VMS_ADMIN_PASSWORD") or getpass.getpass(
        f"Admin password for {args.admin_user}: ")
    try:
        login = call("POST", f"{api}/auth/login",
                     {"username": args.admin_user, "password": admin_password})
    except ApiError as e:
        print(f"Admin login failed: {e}", file=sys.stderr)
        return 1
    token = login["token"]
    if login.get("role") != "ADMIN":
        print(f"Error: {args.admin_user} is not an ADMIN (role {login.get('role')})", file=sys.stderr)
        return 1

    # 2. Register the new user
    password = new_user_password(args)
    if not password:
        print("Error: empty password", file=sys.stderr)
        return 2
    payload = {
        "firstName": args.first_name,
        "lastName": args.last_name,
        "username": args.username,
        "password": password,
        "email": args.email,
        "phoneNumber": args.phone,
        "memberType": args.member_type.upper(),
        "loginRole": args.role.upper(),
    }
    if args.university:
        payload["universityName"] = args.university.upper()
    try:
        created = call("POST", f"{api}/auth/register", payload, token)
    except ApiError as e:
        print(f"Register failed: {e}", file=sys.stderr)
        return 1
    user_id = created.get("userId")
    print(f"OK: created {created.get('username')} (id {user_id})")

    # 3. Discord tag (register doesn't accept it)
    if args.discord_tag:
        try:
            call("PATCH", f"{api}/users/{user_id}", {"discordTag": args.discord_tag}, token)
            print(f"OK: Discord tag set to {args.discord_tag}")
        except ApiError as e:
            print(f"User was created, but setting the Discord tag failed: {e}", file=sys.stderr)
            return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
