public class InvoiceGenerator {

    public String generate(Order order) {
        return """
            === INVOICE %s ===
            Customer: %s
            Paid via %s: $%.2f
            """.formatted(
                order.orderId(),
                order.customerEmail(),
                order.paymentType(),
                order.amount()
            );
    }
}
