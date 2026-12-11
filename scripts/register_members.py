"""
Bulk-register members via POST /api/auth/register.
Requires an ADMIN login (since 2026-12): pass --username/--password or set
VMS_USERNAME/VMS_PASSWORD, like register_events.py.
Edit the MEMBERS list below, or replace it with a CSV loader.
"""
import argparse

import requests

from vms_api import BASE_URL, auth_headers, login

MEMBERS = [
    {
        "firstName": "John",
        "lastName": "Doe",
        "username": "john_doe",
        "password": "ChangeMe123!",
        "email": "john@example.com",
        "phoneNumber": "6912345678",
        "memberType": "MEMBER",         # JUNIOR_MEMBER | MEMBER | ALUMNI
        "universityName": "AUTH",       # AUTH | PAMAK | IHU
        "loginRole": "USER",            # USER | MODERATOR | ADMIN
    },
]


def register_member(member, token):
    resp = requests.post(f"{BASE_URL}/auth/register", json=member, headers=auth_headers(token))
    return resp


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--username")
    parser.add_argument("--password")
    args = parser.parse_args()

    token = login(args.username, args.password)

    for member in MEMBERS:
        resp = register_member(member, token)
        if resp.ok:
            print(f"OK   {member['username']}: {resp.json()}")
        else:
            print(f"FAIL {member['username']} ({resp.status_code}): {resp.text}")


if __name__ == "__main__":
    main()
