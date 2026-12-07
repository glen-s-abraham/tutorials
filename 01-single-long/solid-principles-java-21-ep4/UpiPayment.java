public class UpiPayment implements RefundablePayment {
    public String name() { return "UPI"; }
    public void pay(double amount) { System.out.println("Paid UPI: $" + amount); }
    public String refund(double amount) { return "Refunded UPI: $" + amount; }
}
