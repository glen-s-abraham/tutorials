public class EmailNotifier {

    public void sendConfirmation(String email, String orderId, String invoice) {
        System.out.println("Sending confirmation for " + orderId + " to " + email);
        System.out.println(invoice);
    }
}
