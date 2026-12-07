// EmailNotifier supports BOTH focused roles cleanly
public class EmailNotifier implements OrderNotifier, InvoiceAttachmentSender {
    @Override
    public String notifyCustomer(String recipient, String message) {
        return "EMAIL to " + recipient + ": " + message;
    }

    @Override
    public String sendInvoicePdf(String email, String invoiceText) {
        return "PDF INVOICE to " + email + " (" + invoiceText + ")";
    }
}
