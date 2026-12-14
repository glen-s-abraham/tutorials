import java.util.List;

public class OrderFlowRouter {

    enum OrderStatus {
        PENDING, PAID, PACKED, SHIPPED, REFUNDED
    }

    public static void main(String[] args) {
        System.out.println("=== 1. Switch Fall-Through Bug vs. Java 21 Switch Expression ===");
        inspectSwitchRouting();

        System.out.println("\n=== 2. Choosing Between for-each, Classic for, and while ===");
        inspectLoopChoices();

        System.out.println("\n=== 3. Guard Clauses, continue, and break in Batch Processing ===");
        inspectGuardClausesAndBatch();
    }

    static String naiveClassicSwitch(OrderStatus status) {
        String action;
        switch (status) {
            case PENDING:
                action = "AWAIT_PAYMENT";
                break;
            case PAID:
                action = "DISPATCH_WAREHOUSE"; // BUG: missing break falls through!
            case REFUNDED:
                action = "ISSUE_REFUND";
                break;
            default:
                action = "ARCHIVE_ORDER";
        }
        return action;
    }

    static String routeOrderAction(OrderStatus status) {
        // Exhaustive enum switch expression: zero fall-through, compiler checks all cases
        return switch (status) {
            case PENDING -> "AWAIT_PAYMENT";
            case PAID -> "DISPATCH_WAREHOUSE";
            case PACKED -> "ASSIGN_COURIER";
            case SHIPPED -> "SEND_TRACKING";
            case REFUNDED -> "ISSUE_REFUND";
        };
    }

    static String classifyHttpStatus(int statusCode) {
        return switch (statusCode) {
            case 200, 201 -> "DELIVERED";
            case 429, 502, 503 -> "RETRY_BACKOFF";
            case 400, 401, 403, 404 -> "CLIENT_ERROR";
            default -> {
                String fallback = "UNEXPECTED_" + statusCode;
                yield fallback;
            }
        };
    }

    static void inspectSwitchRouting() {
        OrderStatus incoming = OrderStatus.PAID;
        System.out.println("Naive switch (PAID)  : " + naiveClassicSwitch(incoming) + " (BUG: missing break!)");
        System.out.println("Java 21 switch (PAID): " + routeOrderAction(incoming));
        System.out.println("HTTP 503 routing     : " + classifyHttpStatus(503));
        System.out.println("HTTP 418 routing     : " + classifyHttpStatus(418));
    }

    static void inspectLoopChoices() {
        var queue = List.of(OrderStatus.PAID, OrderStatus.PENDING, OrderStatus.PAID, OrderStatus.SHIPPED);

        // Enhanced for-each: best when reading every element without an index
        int paidCount = 0;
        for (OrderStatus status : queue) {
            if (status == OrderStatus.PAID) {
                paidCount++;
            }
        }
        System.out.println("for-each paid orders : " + paidCount + " of " + queue.size());

        // Classic for loop: best when the numeric index itself matters
        String[] prioritySlots = {"ORD-201", "ORD-202", "ORD-203"};
        for (int i = 0; i < prioritySlots.length; i++) {
            System.out.printf("Classic for slot #%d  : %s%n", i + 1, prioritySlots[i]);
        }

        // Bounded while loop: best when retry count isn't fixed upfront
        int[] webhookResponses = {503, 429, 200};
        int attempt = 0;
        int backoffMs = 100;
        boolean delivered = false;

        while (!delivered && attempt < webhookResponses.length) {
            int code = webhookResponses[attempt];
            String verdict = classifyHttpStatus(code);
            attempt++;
            if ("DELIVERED".equals(verdict)) {
                delivered = true;
            } else {
                System.out.printf("Retry #%d -> HTTP %d (%s), next backoff %dms%n",
                        attempt, code, verdict, backoffMs);
                backoffMs *= 2;
            }
        }
        System.out.printf("Webhook delivered    : %b after %d attempts%n", delivered, attempt);
    }

    static String validateOrderRecord(String record) {
        // Guard clauses: reject invalid inputs early so the happy path stays flat
        if (record == null || record.isBlank()) {
            return "SKIP_EMPTY";
        }
        String[] parts = record.split(":");
        if (parts.length < 2) {
            return "SKIP_MALFORMED";
        }
        if ("FRAUD_HALT".equals(parts[1])) {
            return "HALT_BATCH";
        }
        return "PROCESS_" + parts[0];
    }

    static void inspectGuardClausesAndBatch() {
        String[] batch = {
            "ORD-301:PAID",
            "   ",
            "ORD-302-BAD",
            "ORD-303:PAID",
            "ORD-304:FRAUD_HALT",
            "ORD-305:PAID"
        };

        int processed = 0;
        int skipped = 0;

        for (String record : batch) {
            String decision = validateOrderRecord(record);
            if (decision.startsWith("SKIP_")) {
                skipped++;
                continue; // Jump cleanly to next record without extra nesting
            }
            if ("HALT_BATCH".equals(decision)) {
                System.out.println("Circuit breaker hit  : " + record + " -> halting batch");
                break; // Stop immediately to protect downstream fulfillment
            }
            processed++;
            System.out.println("Dispatched           : " + decision);
        }
        System.out.printf("Batch summary        : processed=%d, skipped=%d, haltedEarly=true%n",
                processed, skipped);
    }
}
