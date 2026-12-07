public class OrderValidator {
    public void validate(Order order) {
        if (order == null || order.orderId() == null || order.orderId().isBlank()) {
            throw new IllegalArgumentException("Order ID is required");
        }
        if (order.amount() <= 0) {
            throw new IllegalArgumentException("Order amount must be positive");
        }
    }
}
