public class SmsNotifier implements OrderNotifier {
    public void notifyCustomer(String recipient, String message) {
        System.out.println("SMS -> " + recipient + ": " + message);
    }
}
