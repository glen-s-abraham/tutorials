#!/usr/bin/env sh
set -eu

java -version 2>&1 | head -n 1
mkdir -p /tmp/idempotency-classes
javac -d /tmp/idempotency-classes PaymentModels.java IdempotencyStore.java PaymentGateway.java IdempotencyDemo.java
java -cp /tmp/idempotency-classes IdempotencyDemo
