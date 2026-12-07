import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class OrderSrpTest {

    @Test
    void validatorRejectsNegativeAmount() {
        OrderValidator validator = new OrderValidator();
        Order badOrder = new Order("ORD-201", "sam@shop.io", -15.0, "CARD");

        assertThrows(IllegalArgumentException.class, () -> validator.validate(badOrder));
    }

    @Test
    void validatorAcceptsValidOrderWithZeroDatabase() {
        OrderValidator validator = new OrderValidator();
        Order validOrder = new Order("ORD-202", "sam@shop.io", 49.99, "CARD");

        assertDoesNotThrow(() -> validator.validate(validOrder));
    }

    @Test
    void invoiceGeneratorFormatsCleanReceipt() {
        InvoiceGenerator generator = new InvoiceGenerator();
        Order order = new Order("ORD-202", "sam@shop.io", 49.99, "CARD");

        String receipt = generator.generate(order);
        assertTrue(receipt.contains("INVOICE ORD-202"));
        assertTrue(receipt.contains("$49.99"));
    }

    @Test
    void gradeCalculatorRunsIndependently() {
        GradeCalculator calc = new GradeCalculator();
        assertEquals("A", calc.calculate(new Student("Maya", 94)));
        assertEquals("B", calc.calculate(new Student("Leo", 82)));
    }
}
