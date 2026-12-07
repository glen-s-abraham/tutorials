#!/usr/bin/env sh
set -e

echo "=== 1. Verify Java 21 LTS Toolchain ==="
java -version 2>&1
javac -version 2>&1

echo ""
echo "=== 2. Compile & Run Environment Readiness Probe ==="
javac -d /tmp/envcheck EnvCheck.java
java -cp /tmp/envcheck EnvCheck
