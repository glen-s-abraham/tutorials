// BEFORE Ep 3: Adding UPI forces edits inside working checkout code
class OrderProcessorBefore {

    void charge(String paymentType, double amount) {
        if ("CARD".equals(paymentType)) {
            System.out.println("Charging card: $" + amount);
        } else if ("PAYPAL".equals(paymentType)) {
            System.out.println("Charging PayPal: $" + amount);
        } else {
            // Every new rail (UPI, Crypto, Wallet) cracks open this method!
            throw new IllegalArgumentException("Unsupported: " + paymentType);
        }
    }
}
