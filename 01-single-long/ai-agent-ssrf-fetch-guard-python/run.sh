#!/bin/sh
set -eu

python3 --version
echo ""
python3 demo.py --mode=naive
echo ""
python3 demo.py --mode=safe
echo ""
python3 -m unittest -v test_safe_fetch.py
