public class InvoiceGenerator {
    public String generate(Order order, String paymentName) {
        return """
            === INVOICE %s ===
            Paid via %s: $%.2f
            """.formatted(order.orderId(), paymentName, order.amount());
    }
}
