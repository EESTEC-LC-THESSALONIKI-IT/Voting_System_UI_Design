import os
import sys

import requests

BASE_URL = "http://eestec-webserver.ee.auth.gr/api"


def login(username=None, password=None):
    username = username or os.environ.get("VMS_USERNAME")
    password = password or os.environ.get("VMS_PASSWORD")
    if not username or not password:
        sys.exit("Missing credentials: pass --username/--password or set VMS_USERNAME/VMS_PASSWORD")

    resp = requests.post(f"{BASE_URL}/auth/login", json={"username": username, "password": password})
    if not resp.ok:
        sys.exit(f"Login failed ({resp.status_code}): {resp.text}")
    return resp.json()["token"]


def auth_headers(token):
    return {"Authorization": f"Bearer {token}"}
