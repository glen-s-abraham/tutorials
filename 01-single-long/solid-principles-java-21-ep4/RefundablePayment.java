// Focused sub-interface: only online rails that truly support instant refunds
public interface RefundablePayment extends PaymentMethod {
    String refund(double amount);
}
