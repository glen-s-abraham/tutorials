public class UpiPayment implements RefundablePayment {
    public String name() { return "UPI"; }
    public void pay(double amount) {}
    public String refund(double amount) { return "Refunded UPI $" + amount; }
}
