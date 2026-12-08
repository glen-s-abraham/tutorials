# Python `subprocess.run(..., shell=True)` OS Command Injection Proof

Verified on **Python 3.12 (`python:3.12-slim`)** with zero external dependencies.

## What This Demonstrates
- `unsafe_report.py`: Builds a shell string (`f"wc -l {name}"`) with `shell=True`. Passing `report.csv; cat .env.example` causes `/bin/sh` to execute the injected command and leak `.env.example`.
- `safe_report.py`: Passes an explicit argument list `["wc", "-l", "--", name]` with default `shell=False` and `--` end-of-options separator, blocking shell metacharacter injection and option/flag injection.

## Run Locally
```bash
sh run.sh
```
