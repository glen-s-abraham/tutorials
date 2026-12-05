#!/usr/bin/env sh
set -eu

echo "=== Java 21 LTS Environment Readiness Check ==="
java -version 2>&1
javac -version 2>&1

BUILD_DIR="/tmp/cwg-ep00-build"
rm -rf "$BUILD_DIR"
mkdir -p "$BUILD_DIR"

javac -d "$BUILD_DIR" EnvCheck.java
java -cp "$BUILD_DIR" EnvCheck
rm -rf "$BUILD_DIR"
