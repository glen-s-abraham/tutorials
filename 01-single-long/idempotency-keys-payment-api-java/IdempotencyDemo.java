import java.time.Clock;
import java.time.Duration;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

public final class IdempotencyDemo {

    public static void main(String[] args) throws Exception {
        System.out.println("=== Idempotency Keys in Java 21: 6 Production Scenarios ===\n");

        // 1. Naive POST endpoint without idempotency key
        var naiveGateway = new PaymentGateway();
        var naiveReq = new PaymentModels.PaymentRequest("ord-9001", "cust-42", 4900, "USD");
        var naiveA = naiveGateway.charge(naiveReq, 0);
        var naiveB = naiveGateway.charge(naiveReq, 0);
        int naiveCharges = naiveGateway.countChargesForOrder("ord-9001");
        System.out.printf("[1/6] NAIVE POST RETRY      -> %s & %s | charges=%d ($%.2f billed!)%n",
                naiveA.chargeId(), naiveB.chargeId(), naiveCharges, (naiveCharges * 4900) / 100.0);
        assertEqual(2, naiveCharges, "Naive endpoint should reproduce double charge");

        // Create guarded store (24-hour TTL) and clean ledger
        var gateway = new PaymentGateway();
        var store = new IdempotencyStore(Duration.ofHours(24), Clock.systemUTC());

        // 2. First idempotent payment request
        var req1 = new PaymentModels.PaymentRequest("ord-9041", "cust-42", 4900, "USD");
        var res2 = store.execute("pay-ord-9041", req1, () -> gateway.charge(req1, 0));
        System.out.printf("[2/6] FIRST CHARGE          -> HTTP %d | %s | replayed=%s | charges=%d%n",
                res2.statusCode(), res2.chargeId(), res2.replayed(),
                gateway.countChargesForOrder("ord-9041"));
        assertEqual(200, res2.statusCode(), "First charge must succeed");
        assertEqual(1, gateway.countChargesForOrder("ord-9041"), "Exactly 1 charge expected");

        // 3. Network retry with identical key + identical payload
        var res3 = store.execute("pay-ord-9041", req1, () -> gateway.charge(req1, 0));
        System.out.printf("[3/6] SAFE NETWORK RETRY    -> HTTP %d | %s | replayed=%s  | charges=%d%n",
                res3.statusCode(), res3.chargeId(), res3.replayed(),
                gateway.countChargesForOrder("ord-9041"));
        assertEqual(200, res3.statusCode(), "Retry must replay HTTP 200");
        assertEqual(res2.chargeId(), res3.chargeId(), "Replayed chargeId must match");
        assertTrue(res3.replayed(), "Retry must set replayed=true");
        assertEqual(1, gateway.countChargesForOrder("ord-9041"), "Still only 1 charge");

        // 4. Payload mismatch with reused key ($49 -> $99)
        var tamperedReq = new PaymentModels.PaymentRequest("ord-9041", "cust-42", 9900, "USD");
        var res4 = store.execute("pay-ord-9041", tamperedReq, () -> gateway.charge(tamperedReq, 0));
        System.out.printf("[4/6] PAYLOAD MISMATCH      -> HTTP %d | %s%n",
                res4.statusCode(), res4.message());
        assertEqual(422, res4.statusCode(), "Mismatched payload must return 422");

        // 5. Concurrent race condition (2 threads hit same new key simultaneously)
        var reqRace = new PaymentModels.PaymentRequest("ord-9042", "cust-88", 7500, "USD");
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        PaymentModels.ApiResponse raceA;
        PaymentModels.ApiResponse raceB;
        try (ExecutorService pool = Executors.newFixedThreadPool(2)) {
            Future<PaymentModels.ApiResponse> f1 = pool.submit(() -> {
                ready.countDown();
                start.await();
                return store.execute("pay-ord-9042", reqRace, () -> gateway.charge(reqRace, 80));
            });
            Future<PaymentModels.ApiResponse> f2 = pool.submit(() -> {
                ready.countDown();
                start.await();
                return store.execute("pay-ord-9042", reqRace, () -> gateway.charge(reqRace, 80));
            });
            ready.await();
            start.countDown();
            raceA = f1.get();
            raceB = f2.get();
        }
        int okCount = (raceA.statusCode() == 200 ? 1 : 0) + (raceB.statusCode() == 200 ? 1 : 0);
        int conflictCount = (raceA.statusCode() == 409 ? 1 : 0) + (raceB.statusCode() == 409 ? 1 : 0);
        int raceCharges = gateway.countChargesForOrder("ord-9042");
        System.out.printf("[5/6] CONCURRENT RACE (2T)  -> %dx HTTP 200, %dx HTTP 409 | charges=%d%n",
                okCount, conflictCount, raceCharges);
        assertEqual(1, okCount, "Exactly 1 concurrent thread should capture");
        assertEqual(1, conflictCount, "Second concurrent thread must receive 409 Conflict");
        assertEqual(1, raceCharges, "Concurrent race must produce only 1 charge");

        // 6. Transient 503 failure releases lock so retry succeeds
        var reqTransient = new PaymentModels.PaymentRequest("ord-9043", "cust-99", 2900, "USD");
        gateway.armOneTransientFailure();
        var attempt1 = store.execute("pay-ord-9043", reqTransient, () -> gateway.charge(reqTransient, 0));
        var attempt2 = store.execute("pay-ord-9043", reqTransient, () -> gateway.charge(reqTransient, 0));
        System.out.printf("[6/6] 503 ROLLBACK & RETRY  -> try1=HTTP %d (unlocked), try2=HTTP %d (%s)%n",
                attempt1.statusCode(), attempt2.statusCode(), attempt2.chargeId());
        assertEqual(503, attempt1.statusCode(), "Attempt 1 must fail transiently with 503");
        assertEqual(200, attempt2.statusCode(), "Attempt 2 must succeed after lock release");
        assertEqual(1, gateway.countChargesForOrder("ord-9043"), "Exactly 1 charge after recovery");

        System.out.printf("%nALL 6/6 IDEMPOTENCY SCENARIOS PASSED | Guarded Ledger Size: %d (Zero Duplicates)%n",
                gateway.snapshotLedger().size());
    }

    private static void assertEqual(Object expected, Object actual, String msg) {
        if (!expected.equals(actual)) {
            throw new AssertionError(msg + " (expected=" + expected + ", actual=" + actual + ")");
        }
    }

    private static void assertTrue(boolean condition, String msg) {
        if (!condition) {
            throw new AssertionError(msg);
        }
    }
}
