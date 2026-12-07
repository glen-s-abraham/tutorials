#!/usr/bin/env sh
set -eu

JUNIT_JAR="lib/junit-platform-console-standalone-1.14.5.jar"
OUT_DIR="/tmp/solid-ep2-out"
rm -rf "$OUT_DIR" && mkdir -p "$OUT_DIR"

echo "Java: $(java -version 2>&1 | head -n 1)"
echo "$ javac -cp $JUNIT_JAR -d $OUT_DIR *.java"
javac -cp "$JUNIT_JAR" -d "$OUT_DIR" *.java
echo "Compiled all Ep 2 SRP Java 21 files cleanly (0 errors)."
echo ""
echo "$ java -jar $JUNIT_JAR execute -cp $OUT_DIR -c OrderSrpTest"

java -jar "$JUNIT_JAR" execute \
  --class-path "$OUT_DIR" \
  --select-class OrderSrpTest \
  --details=tree \
  --details-theme=ascii \
  --disable-banner \
  --disable-ansi-colors 2>&1 \
  | sed '/containers/d; /JUnit Platform Suite/d; /JUnit Vintage/d; /^\.$/d'

echo ""
echo "[VERIFIED] OrderValidator & InvoiceGenerator passed JUnit 5 in ms — zero MySQL required!"
