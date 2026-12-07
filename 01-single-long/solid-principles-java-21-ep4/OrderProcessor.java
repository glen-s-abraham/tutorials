public class OrderProcessor {

    public String processOrder(Order order, PaymentMethod paymentMethod) {
        if (order.amount() <= 0) {
            throw new IllegalArgumentException("Amount must be positive");
        }
        paymentMethod.pay(order.amount());
        return "PROCESSED " + order.orderId() + " via " + paymentMethod.name();
    }
}
