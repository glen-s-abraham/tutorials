public class OrderProcessor {

    public String processOrder(
            String orderId,
            String customerEmail,
            double amount,
            String paymentType
    ) {
        // 1. Validate the order amount
        if (amount <= 0) {
            throw new IllegalArgumentException(
                "Order amount must be positive: " + amount
            );
        }

        // 2. Charge payment (hardcoded if/else chain)
        if ("CARD".equals(paymentType)) {
            System.out.println("Charging card: $" + amount);
        } else if ("PAYPAL".equals(paymentType)) {
            System.out.println("Charging PayPal: $" + amount);
        } else {
            throw new IllegalArgumentException(
                "Unsupported payment: " + paymentType
            );
        }

        // 3. Save order (hardcoded MySQL dependency)
        MySqlOrderRepo repo = new MySqlOrderRepo();
        repo.save(orderId, amount);

        // 4. Build invoice text
        String invoice = """
            === INVOICE %s ===
            Paid via %s: $%.2f
            """.formatted(orderId, paymentType, amount);

        // 5. Send confirmation email (hardcoded SMTP mailer)
        SmtpMailer mailer = new SmtpMailer();
        mailer.send(customerEmail, "Order " + orderId, invoice);

        return invoice;
    }
}
