#!/usr/bin/env python3
"""Summarize sampled GMTO HTTP metrics from a private PHP error log, without echoing any log lines."""
import argparse
import json
from pathlib import Path
from collections import Counter
import math

OPS=("save","page_read","board_open","dashboard","revision_restore","realtime_admit","realtime_check")
KEYS={"type","operation","status","elapsed_ms","sample_percent"}
PREFIX=b'{"type":"gmto_liveboard_http_v1"'
LIMIT=32*1024*1024

def summarize(path):
    data={op:{"times":[],"statuses":Counter(),"sample_percent":set()} for op in OPS}
    malformed=0
    with path.open("rb") as f:
        # Bound total read; refuse silently incomplete reports on oversized logs.
        raw=f.read(LIMIT+1)
        if len(raw)>LIMIT:raise ValueError("Log exceeds analysis size limit")
    for line in raw.splitlines():
        at=line.find(PREFIX)
        if at<0:continue
        try:
            if len(line)-at>512:raise ValueError()
            event=json.loads(line[at:])
            if set(event)!=KEYS or event["type"]!="gmto_liveboard_http_v1" or event["operation"] not in data:raise ValueError()
            ms=event["elapsed_ms"];status=event["status"];sample=event["sample_percent"]
            if type(ms)is not int or not 0<=ms<=3600000 or type(sample)is not int or not 1<=sample<=100 or (status is not None and (type(status)is not int or not 100<=status<=599)):raise ValueError()
        except (ValueError,TypeError,KeyError):malformed+=1;continue
        d=data[event["operation"]];d["times"].append(ms);d["statuses"][str(status) if status is not None else "unknown_exception"]+=1;d["sample_percent"].add(sample)
    report={}
    for op,d in data.items():
        times=sorted(d["times"]);n=len(times)
        if n:report[op]={"sample_count":n,"p50_ms":times[math.ceil(n*.5)-1],"p95_ms":times[math.ceil(n*.95)-1],"sampled_status_counts":dict(d["statuses"]),"configured_sample_percents":sorted(d["sample_percent"])}
    return {"operations":report,"invalid_metric_lines":malformed,"note":"Sampled elapsed request time only; not full counts, DB query time, client-visible latency, or uptime. Unknown exceptions need private server investigation."}

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("private_php_log",type=Path);a=p.parse_args()
    try:print(json.dumps(summarize(a.private_php_log),indent=2));return 0
    except (OSError,ValueError):print(json.dumps({"result":"BLOCKED","note":"Log unavailable or exceeds the 32 MiB limit; analyze a protected rotated segment."}));return 2
if __name__=="__main__":raise SystemExit(main())
