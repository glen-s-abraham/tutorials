// BEFORE Ep 4: Adding refund() onto PaymentMethod breaks Cash on Delivery
interface BrokenPaymentMethod {
    void pay(double amount);
    void refund(double amount);
}

class BrokenCashOnDelivery implements BrokenPaymentMethod {
    public void pay(double amount) {
        System.out.println("Collect cash on delivery: $" + amount);
    }

    public void refund(double amount) {
        throw new UnsupportedOperationException(
            "Cash on Delivery cannot be refunded online!"
        );
    }
}
