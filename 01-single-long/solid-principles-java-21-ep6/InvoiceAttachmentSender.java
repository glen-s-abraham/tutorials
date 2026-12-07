public interface InvoiceAttachmentSender {
    void sendInvoicePdf(String email, String invoiceText);
}
