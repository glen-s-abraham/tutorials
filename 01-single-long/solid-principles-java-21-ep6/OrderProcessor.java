// FINALE (100% SOLID Java 21): Zero hardcoded 'new' tools anywhere!
public class OrderProcessor {

    private final OrderValidator validator;
    private final InvoiceGenerator invoiceGenerator;
    private final OrderRepository repository;
    private final OrderNotifier notifier;

    public OrderProcessor(
            OrderValidator validator,
            InvoiceGenerator invoiceGenerator,
            OrderRepository repository,
            OrderNotifier notifier
    ) {
        this.validator = validator;
        this.invoiceGenerator = invoiceGenerator;
        this.repository = repository;
        this.notifier = notifier;
    }

    public String processOrder(Order order, PaymentMethod paymentMethod) {
        validator.validate(order);
        paymentMethod.pay(order.amount());
        repository.save(order);
        String invoice = invoiceGenerator.generate(order, paymentMethod.name());
        notifier.notifyCustomer(order.customerEmail(), invoice);
        return invoice;
    }
}
