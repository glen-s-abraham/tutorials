public class EmailNotifier implements OrderNotifier, InvoiceAttachmentSender {
    public void notifyCustomer(String recipient, String message) {
        System.out.println("EMAIL -> " + recipient + ": " + message);
    }
    public void sendInvoicePdf(String email, String invoiceText) {
        System.out.println("PDF -> " + email);
    }
}
