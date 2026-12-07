// AFTER Ep 5 (ISP): Focused role interface for basic order confirmations
public interface OrderNotifier {
    String notifyCustomer(String recipient, String message);
}
