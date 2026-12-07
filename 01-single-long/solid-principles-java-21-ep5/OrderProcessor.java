// AFTER Ep 5 (ISP): OrderProcessor only asks for lean OrderNotifier!
public class OrderProcessor {

    public String processOrder(Order order, OrderNotifier notifier) {
        if (order.amount() <= 0) {
            throw new IllegalArgumentException("Amount must be positive");
        }
        // Final red wire left -> cut in Ep 6 (Dependency Inversion)!
        new MySqlOrderRepo().save(order);

        String summary = "Order " + order.orderId() + " confirmed ($" + order.amount() + ")";
        return notifier.notifyCustomer(order.recipient(), summary);
    }
}
