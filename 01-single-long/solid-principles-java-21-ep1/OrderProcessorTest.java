import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class OrderProcessorTest {

    @Test
    void rejectsNegativeOrderAmount() {
        OrderProcessor processor = new OrderProcessor();

        assertThrows(IllegalArgumentException.class, () ->
            processor.processOrder("ORD-101", "sam@shop.io", -10.0, "CARD")
        );
    }

    @Test
    void acceptsValidCardOrder() {
        OrderProcessor processor = new OrderProcessor();

        // We only want to verify valid order processing —
        // but new MySqlOrderRepo() crashes without a live DB!
        String invoice = processor.processOrder(
            "ORD-102", "sam@shop.io", 49.99, "CARD"
        );
        assertTrue(invoice.contains("ORD-102"));
    }
}
