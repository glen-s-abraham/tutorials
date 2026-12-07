// Clean 5-line SmsNotifier — implements ONLY OrderNotifier, zero dead code!
public class SmsNotifier implements OrderNotifier {
    @Override
    public String notifyCustomer(String recipient, String message) {
        return "SMS to " + recipient + ": " + message;
    }
}
