// BEFORE LSP: FixedDepositAccount breaks its parent's promise!
abstract class BankAccountBefore {
    protected double balance;
    void deposit(double amount) { balance += amount; }
    abstract void withdraw(double amount);
}

class FixedDepositBefore extends BankAccountBefore {
    @Override
    void withdraw(double amount) {
        // Surprise runtime crash! Breaks Liskov Substitution.
        throw new UnsupportedOperationException(
            "Fixed deposits cannot be withdrawn early!"
        );
    }
}
