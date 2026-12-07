public class PayPalPayment implements RefundablePayment {
    public String name() { return "PAYPAL"; }
    public void pay(double amount) { System.out.println("Paid PAYPAL: $" + amount); }
    public String refund(double amount) { return "Refunded PAYPAL: $" + amount; }
}
