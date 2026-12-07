// BEFORE Ep 2: 4 distinct jobs tangled inside one method
class OrderProcessorBefore {

    public String processOrder(Order order) {
        // RED ZONE 1: Validation logic
        if (order.amount() <= 0) {
            throw new IllegalArgumentException("Invalid amount");
        }
        // RED ZONE 2: Hardcoded payment logic
        if ("CARD".equals(order.paymentType())) {
            System.out.println("Charging card: $" + order.amount());
        } else if ("PAYPAL".equals(order.paymentType())) {
            System.out.println("Charging PayPal: $" + order.amount());
        }
        // RED ZONE 3: Invoice formatting
        String invoice = "INVOICE " + order.orderId() + ": $" + order.amount();
        // RED ZONE 4: Database saving & Email sending
        new MySqlOrderRepo().save(order);
        new EmailNotifier().sendConfirmation(order.customerEmail(), order.orderId(), invoice);
        return invoice;
    }
}
