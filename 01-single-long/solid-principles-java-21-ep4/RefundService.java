// Compile-time safe: ONLY accepts RefundablePayment (zero runtime surprises!)
public class RefundService {

    public String issueInstantRefund(RefundablePayment payment, double amount) {
        if (amount <= 0) {
            throw new IllegalArgumentException("Refund amount must be positive");
        }
        return payment.refund(amount);
    }
}
