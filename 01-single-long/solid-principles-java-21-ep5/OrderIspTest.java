import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class OrderIspTest {

    @Test
    void smsNotifierWorksWithZeroDummyMethods() {
        OrderProcessor processor = new OrderProcessor();
        Order order = new Order("ORD-501", "+91-9876543210", 39.99);

        String alert = processor.processOrder(order, new SmsNotifier());
        assertTrue(alert.startsWith("SMS to +91-9876543210:"));
    }

    @Test
    void emailNotifierSupportsBothConfirmationAndPdfRoles() {
        EmailNotifier email = new EmailNotifier();
        assertTrue(email.notifyCustomer("sam@shop.io", "Paid").contains("EMAIL to sam@shop.io"));
        assertTrue(email.sendInvoicePdf("sam@shop.io", "ORD-501").contains("PDF INVOICE"));
    }

    @Test
    void basicPrinterImplementsOnlyPrinterRole() {
        Printer basic = new BasicPrinter();
        assertEquals("Printed: Receipt", basic.print("Receipt"));

        AllInOnePrinter pro = new AllInOnePrinter();
        assertEquals("Scanned PDF", pro.scan());
    }
}
