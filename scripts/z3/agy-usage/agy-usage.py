#!/usr/bin/env python3
"""Answers one HTTP request on stdin with `agy -p /usage`, as a T3 HTTP quota source (docs/user/usage.md)."""

import json
import subprocess
import sys

KINDS = {"5h": ("session", "5-hour"), "weekly": ("weekly", "Weekly")}
FAMILIES = {"gemini": "Gemini", "3p": "Claude & GPT"}


def window(group: dict, bucket: dict) -> dict:
    kind, span = KINDS.get(bucket["window"], ("other", bucket["name"]))
    family = FAMILIES.get(bucket["id"].rpartition("-")[0], group["name"])
    reset = bucket["reset_time"]
    return {
        "id": bucket["id"],
        "kind": kind,
        "label": f"{family} · {span}",
        "usedPercent": round(100 * (1 - bucket["remaining_fraction"]), 1),
        # agy gives an unused bucket the epoch as its reset time.
        **({} if reset.startswith("1970") else {"resetsAt": reset}),
    }


def quota() -> dict:
    command = ["agy", "--log-file", "/dev/null", "-p", "/usage", "--output-format", "json"]
    run = subprocess.run(
        command, check=False, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, timeout=9
    )
    if run.returncode != 0:
        sys.exit(f"{' '.join(command)} exited {run.returncode}: {run.stdout.decode()}")
    groups = json.loads(run.stdout)["command"]["data"]["groups"]
    windows = [window(group, bucket) for group in groups for bucket in group["buckets"]]
    account = {"id": "antigravity", "label": "Antigravity", "providerInstanceId": "antigravity"}
    return {"version": 1, "accounts": [{**account, "windows": windows}]}


while sys.stdin.buffer.readline().strip():
    pass
body = json.dumps(quota()).encode()
head = f"HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {len(body)}\r\nConnection: close\r\n\r\n"
sys.stdout.buffer.write(head.encode() + body)
