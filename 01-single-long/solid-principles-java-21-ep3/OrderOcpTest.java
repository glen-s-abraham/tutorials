import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class OrderOcpTest {

    @Test
    void processesCardPaymentCleanly() {
        OrderProcessor processor = new OrderProcessor();
        Order order = new Order("ORD-301", "sam@shop.io", 50.00);

        String invoice = processor.processOrder(order, new CardPayment());
        assertTrue(invoice.contains("Paid via CARD: $50.00"));
    }

    @Test
    void processesPayPalPaymentCleanly() {
        OrderProcessor processor = new OrderProcessor();
        Order order = new Order("ORD-302", "sam@shop.io", 75.00);

        String invoice = processor.processOrder(order, new PayPalPayment());
        assertTrue(invoice.contains("Paid via PAYPAL: $75.00"));
    }

    @Test
    void plugsInBrandNewUpiWithZeroProcessorEdits() {
        OrderProcessor processor = new OrderProcessor();
        Order order = new Order("ORD-303", "sam@shop.io", 29.99);

        String invoice = processor.processOrder(order, new UpiPayment());
        assertTrue(invoice.contains("Paid via UPI: $29.99"));
    }

    @Test
    void plugsInFestivalDiscountWithZeroCalculatorEdits() {
        CleanDiscountCalculator calc = new CleanDiscountCalculator();
        assertEquals(80.0, calc.calculate(new FestivalDiscount(), 100.0), 0.01);
    }
}
