// BEFORE Ep 5: Bloated NotificationService forces SMS to fake HTML & PDF!
interface NotificationService {
    void sendTextAlert(String to, String message);
    void sendHtmlEmail(String to, String htmlBody);
    void sendPdfAttachment(String to, byte[] pdf);
}

class SmsNotifierBefore implements NotificationService {
    public void sendTextAlert(String to, String message) {
        System.out.println("SMS -> " + to + ": " + message);
    }
    public void sendHtmlEmail(String to, String htmlBody) { /* forced dummy */ }
    public void sendPdfAttachment(String to, byte[] pdf) {
        throw new UnsupportedOperationException("SMS cannot attach PDFs!");
    }
}
