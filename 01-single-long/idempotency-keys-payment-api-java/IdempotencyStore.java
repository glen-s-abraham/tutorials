import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

public final class IdempotencyStore {

    private final ConcurrentHashMap<String, PaymentModels.IdempotencyRecord> store =
            new ConcurrentHashMap<>();
    private final Duration ttl;
    private final Clock clock;

    public IdempotencyStore(Duration ttl, Clock clock) {
        this.ttl = ttl;
        this.clock = clock;
    }

    public PaymentModels.ApiResponse execute(
            String key,
            PaymentModels.PaymentRequest req,
            Supplier<PaymentModels.ApiResponse> handler
    ) {
        if (key == null || key.isBlank()) {
            return errorResponse(400, req, "Missing Idempotency-Key header");
        }

        Instant now = clock.instant();
        String hash = PaymentModels.sha256Hex(req.canonicalPayload());

        // Evict expired completed record before acquiring the atomic lock
        PaymentModels.IdempotencyRecord current = store.get(key);
        if (current instanceof PaymentModels.Completed done && now.isAfter(done.expiresAt())) {
            store.remove(key, done);
        }

        PaymentModels.InProgress lock = new PaymentModels.InProgress(hash, now);
        PaymentModels.IdempotencyRecord existing = store.putIfAbsent(key, lock);

        if (existing != null) {
            return switch (existing) {
                case PaymentModels.InProgress inFlight -> {
                    if (!inFlight.payloadHash().equals(hash)) {
                        yield errorResponse(422, req, "Payload mismatch for active key");
                    }
                    yield errorResponse(409, req, "Request already in progress");
                }
                case PaymentModels.Completed done -> {
                    if (!done.payloadHash().equals(hash)) {
                        yield errorResponse(422, req, "Key reused with different payload");
                    }
                    yield done.response().asReplayed();
                }
            };
        }

        try {
            PaymentModels.ApiResponse fresh = handler.get();
            if (fresh.statusCode() >= 500) {
                store.remove(key, lock);
                return fresh;
            }
            var completed = new PaymentModels.Completed(hash, fresh, now.plus(ttl));
            store.replace(key, lock, completed);
            return fresh;
        } catch (RuntimeException ex) {
            store.remove(key, lock);
            return errorResponse(503, req, "Gateway error: " + ex.getMessage());
        }
    }

    private PaymentModels.ApiResponse errorResponse(
            int status, PaymentModels.PaymentRequest req, String msg
    ) {
        return new PaymentModels.ApiResponse(
                status, null, req.orderId(), req.amountCents(), req.currency(), false, msg
        );
    }
}
