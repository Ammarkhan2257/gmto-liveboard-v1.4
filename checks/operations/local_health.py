#!/usr/bin/env python3
"""Single-run, loopback-only LiveBoard health and SQLite metadata probe. No credentials or data rows."""
import argparse
import http.client
import json
from pathlib import Path
import sqlite3
import time
from sqlite_snapshot import REQUIRED, read_only

def http_probe(port, service, timeout=3):
    if not 1<=port<=65535 or service not in ("backend","realtime"):
        raise ValueError("Invalid local probe")
    start=time.monotonic()
    conn=http.client.HTTPConnection("127.0.0.1",port,timeout=timeout)
    result={"service":service,"ok":False,"status":None}
    try:
        conn.request("GET","/up" if service=="backend" else "/health",headers={"Accept":"application/json"})
        resp=conn.getresponse()
        result["status"]=resp.status
        if service=="backend":
            # Liveness only; /up says nothing about authenticated operations or DB health.
            result["ok"]=resp.status==200
        elif resp.status==200:
            try:
                data=json.loads(resp.read(1025))
                result["ok"]=isinstance(data,dict) and set(data)=={"ok"} and data["ok"] is True
            except (ValueError,UnicodeError):pass
    except (OSError,http.client.HTTPException):pass
    finally:
        conn.close()
    result["elapsed_ms"]=round((time.monotonic()-start)*1000,1)
    return result

def sqlite_probe(path,timeout=3):
    start=time.monotonic()
    result={"service":"sqlite","ok":False,"missing_core_tables":None,"asset_table_present":None}
    conn=None
    try:
        conn=read_only(path)
        conn.set_progress_handler(lambda:int(time.monotonic()-start>timeout),1000)
        conn.execute("PRAGMA query_only=ON")
        conn.execute("SELECT 1").fetchone()
        tables={r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        result["missing_core_tables"]=sorted(REQUIRED-tables)
        result["asset_table_present"]="lb_assets" in tables
        result["ok"]=not result["missing_core_tables"]
    except (OSError,ValueError,sqlite3.Error):pass
    finally:
        if conn:conn.close()
    result["elapsed_ms"]=round((time.monotonic()-start)*1000,1)
    return result

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--backend-port",type=int,default=8000)
    p.add_argument("--realtime-port",type=int,default=8787)
    p.add_argument("--sqlite",type=Path,help="Explicit local SQLite file, optional")
    a=p.parse_args()
    try:
        checks=[http_probe(a.backend_port,"backend"),http_probe(a.realtime_port,"realtime")]
    except ValueError:p.error("Use valid TCP ports")
    if a.sqlite:checks.append(sqlite_probe(a.sqlite))
    print(json.dumps({"checks":checks,"scope":"Local liveness and optional SQLite metadata only; not authenticated readiness, MySQL, or drawing/save latency."},indent=2))
    return 0 if all(x["ok"] for x in checks) else 2
if __name__=="__main__":raise SystemExit(main())
