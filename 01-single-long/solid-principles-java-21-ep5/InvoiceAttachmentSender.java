// Separate role interface: ONLY classes that actually email PDF invoices
public interface InvoiceAttachmentSender {
    String sendInvoicePdf(String email, String invoiceText);
}
