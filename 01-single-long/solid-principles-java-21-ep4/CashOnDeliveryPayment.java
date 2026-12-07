// Honest contract: CashOnDeliveryPayment ONLY implements PaymentMethod.
// Java's compiler now blocks passing it into RefundService!
public class CashOnDeliveryPayment implements PaymentMethod {
    public String name() { return "CASH_ON_DELIVERY"; }
    public void pay(double amount) {
        System.out.println("Scheduled cash collection: $" + amount);
    }
}
