#!/usr/bin/env python3
"""Local SQLite-only LiveBoard backup and verification. Never restores or modifies application data."""
import argparse
import hashlib
import json
from pathlib import Path
import sqlite3
import sys
import time
from datetime import datetime, timezone

REQUIRED = {"users", "migrations", "lb_rooms", "lb_lessons", "lb_pages", "lb_revisions", "lb_operations"}
DB_NAME = "liveboard.sqlite"
META_NAME = "snapshot.json"

def sha(path):
    h=hashlib.sha256()
    with path.open("rb") as f:
        for b in iter(lambda:f.read(1024*1024),b""):
            h.update(b)
    return h.hexdigest()

def read_only(path):
    if not path.is_file() or path.is_symlink():
        raise ValueError("Database must be an existing regular file")
    return sqlite3.connect(path.resolve().as_uri()+"?mode=ro",uri=True,timeout=2)

def inspect(conn, deadline):
    conn.set_progress_handler(lambda: int(time.monotonic()>deadline),10000)
    try:
        if tuple(conn.execute("PRAGMA integrity_check").fetchall()) != (("ok",),):
            raise ValueError("Integrity check failed")
        names={r[0] for r in conn.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        if not REQUIRED <= names:
            raise ValueError("Not a recognized LiveBoard database")
        if conn.execute("PRAGMA foreign_key_check").fetchone() is not None:
            raise ValueError("Foreign key check failed")
        return {"migration_count":conn.execute("SELECT count(*) FROM migrations").fetchone()[0],
                "asset_table_present":"lb_assets" in names}
    finally:
        conn.set_progress_handler(None,0)

def create(source, output, seconds=120):
    if not 1 <= seconds <= 3600:
        raise ValueError("Duration outside allowed range")
    if source.is_symlink() or output.exists() or output.is_symlink():
        raise ValueError("Refusing redirected or existing output")
    source=source.resolve(strict=True)
    output=output.absolute()
    if output == source or source.parent == output or output in source.parents:
        raise ValueError("Invalid output")
    parent=output.parent.resolve(strict=True)
    output=parent/output.name
    # Explicit new directory; never overwrite a prior backup.
    deadline=time.monotonic()+seconds
    src=read_only(source)
    try:
        names={r[0] for r in src.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        if not REQUIRED <= names:
            raise ValueError("Not a recognized LiveBoard database")
        output.mkdir(mode=0o700)
        dst=sqlite3.connect(str(output/DB_NAME),timeout=2)
        try:
            def progress(status, remaining, total):
                if time.monotonic() > deadline:
                    raise TimeoutError("Backup time limit exceeded")
            src.backup(dst,pages=128,progress=progress,sleep=0.05)
            # Use rollback journal in the independent backup so a single file is sufficient.
            if dst.execute("PRAGMA journal_mode=DELETE").fetchone()[0].lower() != "delete":
                raise ValueError("Could not make independent snapshot")
            details=inspect(dst,deadline)
        finally:
            dst.close()
        db=output/DB_NAME
        meta={"format":1,"created_utc":datetime.now(timezone.utc).isoformat(),
              "bytes":db.stat().st_size,"sha256":sha(db),**details}
        with (output/META_NAME).open("x",encoding="utf-8") as f:
            json.dump(meta,f,indent=2)
        return verify(output,seconds)
    finally:
        src.close()

def verify(folder, seconds=120):
    if not 1 <= seconds <= 3600 or folder.is_symlink():
        raise ValueError("Invalid backup verification request")
    db=folder/DB_NAME
    mf=folder/META_NAME
    if mf.is_symlink() or not mf.is_file() or not db.is_file() or db.is_symlink():
        raise ValueError("Incomplete or redirected backup")
    if any((folder/(DB_NAME+s)).exists() for s in ("-wal","-shm","-journal")):
        raise ValueError("Unexpected auxiliary database files")
    meta=json.loads(mf.read_text(encoding="utf-8"))
    if meta.get("format")!=1 or db.stat().st_size!=meta.get("bytes") or sha(db)!=meta.get("sha256"):
        raise ValueError("Snapshot hash mismatch")
    conn=read_only(db)
    try:
        details=inspect(conn,time.monotonic()+seconds)
    finally:
        conn.close()
    if any(meta.get(k)!=v for k,v in details.items()):
        raise ValueError("Snapshot metadata mismatch")
    return {"result":"VERIFIED_SQLITE_SNAPSHOT",**details,"bytes":meta["bytes"],"sha256":meta["sha256"],
            "note":"File-level integrity verified; no restore performed. Backup contains private data; keep on protected storage."}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    sub=p.add_subparsers(dest="command",required=True)
    b=sub.add_parser("backup");b.add_argument("source",type=Path);b.add_argument("new_private_directory",type=Path)
    v=sub.add_parser("verify");v.add_argument("directory",type=Path)
    for s in (b,v):s.add_argument("--seconds",type=int,default=120)
    a=p.parse_args()
    try:
        r=create(a.source,a.new_private_directory,a.seconds) if a.command=="backup" else verify(a.directory,a.seconds)
        print(json.dumps(r,indent=2));return 0
    except (OSError,sqlite3.Error,ValueError,KeyError,TypeError) as ex:
        # Incomplete output is retained but is never a verified backup; do not delete it automatically.
        print(json.dumps({"result":"BLOCKED_OR_INCOMPLETE","error_type":type(ex).__name__,
            "note":"Do not rely on an incomplete backup. Existing data was not restored or overwritten."}))
        return 2
if __name__=="__main__":
    sys.exit(main())
