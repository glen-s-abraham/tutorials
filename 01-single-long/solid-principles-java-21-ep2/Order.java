public record Order(
    String orderId,
    String customerEmail,
    double amount,
    String paymentType
) {}
