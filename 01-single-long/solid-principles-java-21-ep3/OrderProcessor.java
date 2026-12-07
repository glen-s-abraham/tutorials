// AFTER Ep 3 (OCP): Zero if/else payment chains — just plug in PaymentMethod!
public class OrderProcessor {

    private final OrderValidator validator = new OrderValidator();
    private final InvoiceGenerator invoiceGenerator = new InvoiceGenerator();
    private final EmailNotifier emailNotifier = new EmailNotifier();

    public String processOrder(Order order, PaymentMethod paymentMethod) {
        validator.validate(order);

        // Open for extension (UPI, Crypto...), closed for modification!
        paymentMethod.pay(order.amount());

        // Still hardcoded MySQL -> fixed in Ep 6 (DIP)
        new MySqlOrderRepo().save(order);

        String invoice = invoiceGenerator.generate(order, paymentMethod.name());
        emailNotifier.sendConfirmation(order.customerEmail(), order.orderId(), invoice);
        return invoice;
    }
}
