// Brand-new file for UPI — ZERO lines changed in OrderProcessor!
public class UpiPayment implements PaymentMethod {
    @Override
    public String name() { return "UPI"; }

    @Override
    public void pay(double amount) {
        System.out.println("Charging UPI instant rail: $" + amount);
    }
}
