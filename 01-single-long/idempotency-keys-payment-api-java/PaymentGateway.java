import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicInteger;

public final class PaymentGateway {

    private final AtomicInteger sequence = new AtomicInteger(1000);
    private final CopyOnWriteArrayList<String> ledger = new CopyOnWriteArrayList<>();
    private final AtomicBoolean failNextTransient = new AtomicBoolean(false);

    public void armOneTransientFailure() {
        failNextTransient.set(true);
    }

    public PaymentModels.ApiResponse charge(
            PaymentModels.PaymentRequest req,
            long simulatedLatencyMs
    ) {
        if (simulatedLatencyMs > 0) {
            try {
                Thread.sleep(simulatedLatencyMs);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
        }

        if (failNextTransient.compareAndSet(true, false)) {
            return new PaymentModels.ApiResponse(
                    503, null, req.orderId(), req.amountCents(), req.currency(),
                    false, "Upstream card processor timeout"
            );
        }

        String chargeId = "ch_" + sequence.incrementAndGet();
        ledger.add(chargeId + ":" + req.orderId() + ":" + req.amountCents());
        return new PaymentModels.ApiResponse(
                200, chargeId, req.orderId(), req.amountCents(), req.currency(),
                false, "Payment captured"
        );
    }

    public int countChargesForOrder(String orderId) {
        int count = 0;
        for (String entry : ledger) {
            if (entry.contains(":" + orderId + ":")) {
                count++;
            }
        }
        return count;
    }

    public List<String> snapshotLedger() {
        return List.copyOf(ledger);
    }
}
