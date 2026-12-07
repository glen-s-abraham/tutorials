import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class OrderLspTest {

    @Test
    void brokenCashOnDeliveryExplodesWithUnsupportedOperation() {
        BrokenPaymentMethod cod = new BrokenCashOnDelivery();
        assertThrows(UnsupportedOperationException.class, () -> cod.refund(25.0));
    }

    @Test
    void refundableOnlinePaymentsRefundCleanly() {
        RefundService refunds = new RefundService();
        assertEquals("Refunded CARD: $40.0", refunds.issueInstantRefund(new CardPayment(), 40.0));
        assertEquals("Refunded UPI: $15.0", refunds.issueInstantRefund(new UpiPayment(), 15.0));
    }

    @Test
    void cashOnDeliveryProcessesOrderSafely() {
        OrderProcessor processor = new OrderProcessor();
        Order order = new Order("ORD-401", "sam@shop.io", 65.0);
        String result = processor.processOrder(order, new CashOnDeliveryPayment());
        assertTrue(result.contains("CASH_ON_DELIVERY"));
    }

    @Test
    void savingsAccountSupportsWithdrawWithoutBreakingFixedDeposit() {
        WithdrawableAccount savings = new SavingsAccount();
        savings.deposit(500.0);
        savings.withdraw(120.0);
        assertEquals(380.0, savings.balance(), 0.01);

        BankAccount fd = new FixedDepositAccount();
        fd.deposit(1000.0);
        assertEquals(1000.0, fd.balance(), 0.01);
    }
}
