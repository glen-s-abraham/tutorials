public class PayPalPayment implements RefundablePayment {
    public String name() { return "PAYPAL"; }
    public void pay(double amount) {}
    public String refund(double amount) { return "Refunded PAYPAL $" + amount; }
}
