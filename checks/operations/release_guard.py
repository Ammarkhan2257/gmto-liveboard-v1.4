#!/usr/bin/env python3
"""Read-only source/package preflight for the separate GMTO LiveBoard. Python 3.9+."""
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import shutil
import sys

COMPONENTS = ("FRONTEND", "BACKEND", "REALTIME")
MANIFEST = "CHECKS/operations/source-manifest-v2940.json"

def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()

def relative(name):
    p = PurePosixPath(name)
    if (not isinstance(name, str) or str(p) != name or p.is_absolute()
        or any(part in ("..", ".") or ":" in part or "\\" in part or part.startswith(".") for part in p.parts)
        or len(p.parts) < 2 or p.parts[0] not in COMPONENTS):
        raise ValueError("Unsafe manifest path")
    return p

def safe_file(root, parts):
    p = root
    for part in parts:
        p = p / part
        if p.is_symlink():
            raise ValueError("Symlink in inspected source tree")
        # Junctions on Windows can redirect a path outside its intended tree.
        if hasattr(p, "is_junction") and p.is_junction():
            raise ValueError("Junction in inspected source tree")
    if p.exists() and not p.is_file():
        raise ValueError("Expected regular source file")
    return p

def inventory(root):
    result = {}
    for component in COMPONENTS:
        folder = root / component
        if not folder.is_dir() or folder.is_symlink():
            raise ValueError("Missing or redirected component")
        for base, dirs, files in os.walk(folder, followlinks=False):
            for name in dirs:
                path = Path(base) / name
                if path.is_symlink() or (hasattr(path, "is_junction") and path.is_junction()):
                    raise ValueError("Redirected source directory")
            for name in files:
                path = Path(base) / name
                key = path.relative_to(root).as_posix()
                relative(key)
                if safe_file(root, PurePosixPath(key).parts).is_file():
                    result[key] = {"sha256": digest(path), "bytes": path.stat().st_size}
                else:
                    raise ValueError("Missing source file")
    return result

def verify_package(root):
    manifest = json.loads((root / MANIFEST).read_text(encoding="utf-8"))
    if manifest.get("version") != "2.9.40" or manifest.get("baseline") != "2.9.39":
        raise ValueError("Unexpected release identity")
    expected = manifest["files"]
    if not isinstance(expected, dict) or not expected:
        raise ValueError("Empty manifest")
    folded = set()
    for name, value in expected.items():
        relative(name)
        if name.casefold() in folded:
            raise ValueError("Case-colliding source paths")
        folded.add(name.casefold())
        if not re.fullmatch("[a-f0-9]{64}", value["sha256"]) or type(value["bytes"]) is not int or value["bytes"] < 0:
            raise ValueError("Invalid manifest entry")
    actual = inventory(root)
    return {"package_matches_manifest": actual == expected,
        "files": len(expected), "missing": sorted(expected.keys()-actual.keys()),
        "unexpected": sorted(actual.keys()-expected.keys()),
        "changed": sorted(k for k in actual.keys() & expected.keys() if actual[k] != expected[k])}, expected

def preflight(root, roots):
    status, expected = verify_package(root)
    if not status["package_matches_manifest"]:
        return {"package": status, "result": "BLOCKED_PACKAGE_INTEGRITY"}
    # These markers identify the intended components, not proof of an installed application.
    markers = {"FRONTEND": ("package.json", "vite.online.config.ts", "src/OnlineApp.tsx"),
               "BACKEND": ("artisan", "composer.json", "routes/web.php", "routes/api.php"),
               "REALTIME": ("package.json", "server.mjs")}
    paths = {c: Path(roots[c]).resolve(strict=True) for c in COMPONENTS}
    for a in paths.values():
        if not a.is_dir() or any(a == b or a in b.parents or b in a.parents for b in paths.values() if a != b) or a == root or a in root.parents or root in a.parents:
            raise ValueError("Use separate installed component roots, outside the package")
    if len(set(paths.values())) != 3:
        raise ValueError("Component roots must be distinct")
    report = {}
    for c, folder in paths.items():
        marker_missing = [m for m in markers[c] if not safe_file(folder, PurePosixPath(m).parts).is_file()]
        counts = {"same": [], "changed_review_required": [], "missing": []}
        for name, info in expected.items():
            pp = relative(name)
            if pp.parts[0] != c:
                continue
            dest = safe_file(folder, pp.parts[1:])
            state = "missing" if not dest.is_file() else "same" if digest(dest) == info["sha256"] else "changed_review_required"
            counts[state].append("/".join(pp.parts[1:]))
        report[c] = {"missing_installation_markers": marker_missing, **counts}
    backend = paths["BACKEND"]
    route_names = [PurePosixPath(k).name for k in expected if k.startswith("BACKEND/routes/")]
    route_text = "\n".join(p.read_text(encoding="utf-8",errors="replace") for f in ("routes/web.php","routes/api.php")
                           if (p := safe_file(backend,PurePosixPath(f).parts)).is_file())
    # Literal filename detection is only a review hint; actual artisan route:list is mandatory.
    route_review = {name: ("literal_reference_present" if name in route_text else "manual_registration_review") for name in sorted(route_names)}
    migrations = sorted(PurePosixPath(k).name for k in expected if k.startswith("BACKEND/database/migrations/"))
    installed = [name for name in migrations if safe_file(backend, ("database","migrations",name)).is_file()]
    return {"package":status, "components":report, "route_review":route_review,
            "overlay_migration_files":len(migrations), "present_migration_files":len(installed),
            "missing_migration_files":sorted(set(migrations)-set(installed)),
            "runtime_tools_on_path":{t:bool(shutil.which(t)) for t in ("node","npm","php","composer")},
            "result":"REVIEW_REQUIRED", "note":"Read-only inventory. No merge, build, migration or deployment performed. Changed or missing files need review. Route and migration filenames do not prove registration or execution."}

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("package",type=Path)
    p.add_argument("--frontend",type=Path)
    p.add_argument("--backend",type=Path)
    p.add_argument("--realtime",type=Path)
    a=p.parse_args()
    try:
        root=a.package.resolve(strict=True)
        supplied=[a.frontend,a.backend,a.realtime]
        if any(supplied) and not all(supplied):
            p.error("Pass all three installed component roots or none")
        if all(supplied):
            report=preflight(root,dict(zip(COMPONENTS,supplied)))
        else:
            report,_=verify_package(root)
        print(json.dumps(report,indent=2))
        return 0 if report.get("package_matches_manifest") else 2 if (report.get("result")=="BLOCKED_PACKAGE_INTEGRITY" or report.get("package_matches_manifest") is False) else 3
    except (OSError, ValueError, KeyError, TypeError) as ex:
        print(json.dumps({"result":"BLOCKED","error_type":type(ex).__name__}))
        return 2
if __name__ == "__main__":
    sys.exit(main())
