import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;

public final class PaymentModels {

    public record PaymentRequest(
            String orderId,
            String customerId,
            long amountCents,
            String currency
    ) {
        public String canonicalPayload() {
            return orderId + "|" + customerId + "|" + amountCents + "|" + currency;
        }
    }

    public record ApiResponse(
            int statusCode,
            String chargeId,
            String orderId,
            long amountCents,
            String currency,
            boolean replayed,
            String message
    ) {
        public ApiResponse asReplayed() {
            return new ApiResponse(
                    statusCode, chargeId, orderId, amountCents, currency, true, message
            );
        }
    }

    public sealed interface IdempotencyRecord permits InProgress, Completed {
        String payloadHash();
    }

    public record InProgress(String payloadHash, Instant startedAt)
            implements IdempotencyRecord {}

    public record Completed(String payloadHash, ApiResponse response, Instant expiresAt)
            implements IdempotencyRecord {}

    public static String sha256Hex(String canonical) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(canonical.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }
}
