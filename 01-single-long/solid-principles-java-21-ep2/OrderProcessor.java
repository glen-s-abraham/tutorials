// AFTER Ep 2 (SRP): OrderProcessor coordinates focused helpers
public class OrderProcessor {

    private final OrderValidator validator = new OrderValidator();
    private final InvoiceGenerator invoiceGenerator = new InvoiceGenerator();
    private final EmailNotifier emailNotifier = new EmailNotifier();

    public String processOrder(Order order) {
        // 1. Delegate validation
        validator.validate(order);

        // 2. Payment chain (still hardcoded -> fixed in Ep 3: OCP!)
        if ("CARD".equals(order.paymentType())) {
            System.out.println("Charging card: $" + order.amount());
        } else if ("PAYPAL".equals(order.paymentType())) {
            System.out.println("Charging PayPal: $" + order.amount());
        } else {
            throw new IllegalArgumentException("Unsupported: " + order.paymentType());
        }

        // 3. Database save (still hardcoded -> fixed in Ep 6: DIP!)
        new MySqlOrderRepo().save(order);

        // 4. Delegate invoice generation & confirmation email
        String invoice = invoiceGenerator.generate(order);
        emailNotifier.sendConfirmation(order.customerEmail(), order.orderId(), invoice);
        return invoice;
    }
}
