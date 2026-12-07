public class EmailNotifier {
    public void sendConfirmation(String email, String orderId, String invoice) {
        System.out.println("Confirmation sent for " + orderId + " to " + email);
    }
}
