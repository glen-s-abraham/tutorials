import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class OrderDipTest {

    @Test
    void fullOrderProcessorPassesInMillisecondsWithZeroDatabase() {
        InMemoryOrderRepo fakeRepo = new InMemoryOrderRepo();
        FakeNotifier fakeNotifier = new FakeNotifier();

        OrderProcessor processor = new OrderProcessor(
            new OrderValidator(),
            new InvoiceGenerator(),
            fakeRepo,
            fakeNotifier
        );

        Order order = new Order("ORD-601", "sam@shop.io", 89.99);
        String invoice = processor.processOrder(order, new UpiPayment());

        assertEquals(1, fakeRepo.savedOrders.size());
        assertEquals(1, fakeNotifier.sentMessages.size());
        assertTrue(invoice.contains("Paid via UPI: $89.99"));
    }

    @Test
    void worksWithCardPayPalAndCashOnDelivery() {
        InMemoryOrderRepo fakeRepo = new InMemoryOrderRepo();
        FakeNotifier fakeNotifier = new FakeNotifier();
        OrderProcessor processor = new OrderProcessor(
            new OrderValidator(), new InvoiceGenerator(), fakeRepo, fakeNotifier
        );

        processor.processOrder(new Order("ORD-602", "a@b.io", 20.0), new CardPayment());
        processor.processOrder(new Order("ORD-603", "a@b.io", 30.0), new PayPalPayment());
        processor.processOrder(new Order("ORD-604", "a@b.io", 40.0), new CashOnDeliveryPayment());

        assertEquals(3, fakeRepo.savedOrders.size());
    }

    @Test
    void lightSwitchControlsAnySwitchableDevice() {
        assertEquals("LED bulb ON", new LightSwitch(new LedBulb()).flipOn());
        assertEquals("Smart fan spinning", new LightSwitch(new SmartFan()).flipOn());
    }
}
