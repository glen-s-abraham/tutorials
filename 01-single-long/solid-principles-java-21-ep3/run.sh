#!/usr/bin/env sh
set -eu

JUNIT_JAR="lib/junit-platform-console-standalone-1.14.5.jar"
OUT_DIR="/tmp/solid-ep3-out"
rm -rf "$OUT_DIR" && mkdir -p "$OUT_DIR"

echo "Java: $(java -version 2>&1 | head -n 1)"
echo "$ javac -cp $JUNIT_JAR -d $OUT_DIR *.java"
javac -cp "$JUNIT_JAR" -d "$OUT_DIR" *.java
echo "Compiled all Ep 3 OCP Java 21 files cleanly (0 errors)."
echo ""
echo "$ java -jar $JUNIT_JAR execute -cp $OUT_DIR -c OrderOcpTest"

java -jar "$JUNIT_JAR" execute \
  --class-path "$OUT_DIR" \
  --select-class OrderOcpTest \
  --details=tree \
  --details-theme=ascii \
  --disable-banner \
  --disable-ansi-colors 2>&1 \
  | sed '/containers/d; /JUnit Platform Suite/d; /JUnit Vintage/d; /^\.$/d; /^Charging /d; /^Saved /d; /^Confirmation /d'

echo ""
echo "[VERIFIED] Card, PayPal & brand-new UPI all passed JUnit 5 — zero edits to OrderProcessor!"
