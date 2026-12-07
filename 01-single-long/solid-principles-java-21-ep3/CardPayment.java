public class CardPayment implements PaymentMethod {
    @Override
    public String name() { return "CARD"; }

    @Override
    public void pay(double amount) {
        System.out.println("Charging card: $" + amount);
    }
}
