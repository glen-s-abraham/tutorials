public class PayPalPayment implements PaymentMethod {
    @Override
    public String name() { return "PAYPAL"; }

    @Override
    public void pay(double amount) {
        System.out.println("Charging PayPal: $" + amount);
    }
}
