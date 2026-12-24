#!/usr/bin/env sh
set -eu

java -version 2>&1 | head -n 1
mkdir -p /tmp/cb-classes
javac -d /tmp/cb-classes CircuitBreaker.java CheckoutResilienceDemo.java
java -cp /tmp/cb-classes CheckoutResilienceDemo
