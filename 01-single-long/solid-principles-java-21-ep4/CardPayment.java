public class CardPayment implements RefundablePayment {
    public String name() { return "CARD"; }
    public void pay(double amount) { System.out.println("Paid CARD: $" + amount); }
    public String refund(double amount) { return "Refunded CARD: $" + amount; }
}
