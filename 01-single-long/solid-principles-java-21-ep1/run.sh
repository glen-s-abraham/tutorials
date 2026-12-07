#!/usr/bin/env sh
set -eu

JUNIT_JAR="lib/junit-platform-console-standalone-1.14.5.jar"
OUT_DIR="/tmp/solid-ep1-out"
rm -rf "$OUT_DIR" && mkdir -p "$OUT_DIR"

echo "Java: $(java -version 2>&1 | head -n 1)"
echo "$ javac -cp $JUNIT_JAR -d $OUT_DIR *.java"
javac -cp "$JUNIT_JAR" -d "$OUT_DIR" OrderProcessor.java MySqlOrderRepo.java SmtpMailer.java OrderProcessorTest.java
echo "Compiled 4 Java 21 files cleanly (0 errors)."
echo ""
echo "$ java -jar $JUNIT_JAR execute -cp $OUT_DIR -c OrderProcessorTest"

set +e
JUNIT_OUT=$(java -jar "$JUNIT_JAR" execute \
  --class-path "$OUT_DIR" \
  --select-class OrderProcessorTest \
  --details=tree \
  --details-theme=ascii \
  --disable-banner \
  --disable-ansi-colors 2>&1)
JUNIT_EXIT=$?
set -e

echo "$JUNIT_OUT" | sed '/java\.base\//d; /\[\.\.\.\]/d; /containers/d; /JUnit Platform Suite/d; /JUnit Vintage/d; /MethodSource/d; /^\.$/d'
echo ""

if [ "$JUNIT_EXIT" -eq 0 ]; then
  echo "ERROR: Expected JUnit 5 test to fail due to hardcoded MySqlOrderRepo!" >&2
  exit 1
fi

echo "$JUNIT_OUT" | grep -q "MySQL connection failed at 127.0.0.1:3306"
echo "[VERIFIED] JUnit 5 exited with code $JUNIT_EXIT: hardcoded MySqlOrderRepo broke a unit test."
