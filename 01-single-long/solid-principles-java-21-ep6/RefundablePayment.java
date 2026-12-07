public interface RefundablePayment extends PaymentMethod {
    String refund(double amount);
}
