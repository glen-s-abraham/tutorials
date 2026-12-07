// AFTER Ep 4 (LSP): PaymentMethod stays honest — only promises pay()
public interface PaymentMethod {
    String name();
    void pay(double amount);
}
