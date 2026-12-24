import java.time.Duration;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicLong;

public final class CheckoutResilienceDemo {

    private static final class FraudScoringClient {
        private volatile boolean degraded = true;

        String scoreOrder(String orderId) {
            if (degraded) {
                throw new RuntimeException("Fraud API timeout after 2000ms for " + orderId);
            }
            return "RISK_LOW(" + orderId + ")";
        }

        void setDegraded(boolean degraded) {
            this.degraded = degraded;
        }
    }

    public static void main(String[] args) {
        System.out.println("=== 1. Naive Direct Caller (No Circuit Breaker) ===");
        FraudScoringClient fraudApi = new FraudScoringClient();
        int naiveBlockedMs = 0;
        for (int i = 1; i <= 5; i++) {
            String orderId = "ORD-10" + i;
            try {
                fraudApi.scoreOrder(orderId);
            } catch (RuntimeException ex) {
                naiveBlockedMs += 2000;
                System.out.printf("  [%s] FAILED after 2000ms timeout -> %s%n", orderId, ex.getMessage());
            }
        }
        System.out.printf("  Total worker-thread time burned: %dms (5/5 threads blocked)%n%n", naiveBlockedMs);

        System.out.println("=== 2. Circuit Breaker Protected Checkout (threshold=3, open=10s, probes=2) ===");
        AtomicLong simulatedNanos = new AtomicLong(0L);
        CircuitBreaker breaker = new CircuitBreaker(3, Duration.ofSeconds(10), 2, simulatedNanos::get);

        // Phase A: 3 consecutive failures trip CLOSED -> OPEN; requests 4 & 5 fail fast
        for (int i = 1; i <= 5; i++) {
            String orderId = "ORD-20" + i;
            var result = breaker.execute(() -> fraudApi.scoreOrder(orderId));
            printOutcome(orderId, result);
        }

        // Phase B: Advance monotonic clock 10s -> OPEN transitions to HALF_OPEN; single probe fails -> re-opens
        System.out.println("\n--- Advancing monotonic clock +10s (cooldown elapsed) ---");
        simulatedNanos.addAndGet(Duration.ofSeconds(10).toNanos());
        var probeFail = breaker.execute(() -> fraudApi.scoreOrder("ORD-206"));
        printOutcome("ORD-206 (canary probe #1)", probeFail);

        // Phase C: Fraud API recovers; advance 10s -> test single-probe guard against concurrent request
        System.out.println("\n--- Fraud API recovers; advancing monotonic clock +10s ---");
        fraudApi.setDegraded(false);
        simulatedNanos.addAndGet(Duration.ofSeconds(10).toNanos());

        AtomicBoolean herdRejected = new AtomicBoolean(false);
        var probeOk1 = breaker.execute(() -> {
            // Simulate a concurrent checkout request arriving while the canary probe is in flight
            var concurrent = breaker.execute(() -> fraudApi.scoreOrder("ORD-208"));
            if (concurrent instanceof CircuitBreaker.CallResult.ShortCircuited<String>) {
                herdRejected.set(true);
            }
            printOutcome("ORD-208 (concurrent herd)", concurrent);
            return fraudApi.scoreOrder("ORD-207");
        });
        printOutcome("ORD-207 (canary probe #2)", probeOk1);

        var probeOk2 = breaker.execute(() -> fraudApi.scoreOrder("ORD-209"));
        printOutcome("ORD-209 (canary probe #3)", probeOk2);

        var steadyTraffic = breaker.execute(() -> fraudApi.scoreOrder("ORD-210"));
        printOutcome("ORD-210 (normal traffic)", steadyTraffic);

        System.out.printf("%nSummary: finalState=%s | herdBlockedInHalfOpen=%s | fastFailed=3%n",
                breaker.currentState(), herdRejected.get());
    }

    private static void printOutcome(String label, CircuitBreaker.CallResult<String> result) {
        switch (result) {
            case CircuitBreaker.CallResult.Success<String> s ->
                    System.out.printf("  [%s] OK -> %s | state=%s%n", label, s.value(), s.state());
            case CircuitBreaker.CallResult.Failure<String> f ->
                    System.out.printf("  [%s] FAIL -> %s | state=%s%n", label, f.reason(), f.state());
            case CircuitBreaker.CallResult.ShortCircuited<String> sc ->
                    System.out.printf("  [%s] FAST-FAIL (fallback queued, retryAfter=%dms) | state=%s%n",
                            label, sc.retryAfterMs(), sc.state());
        }
    }
}
