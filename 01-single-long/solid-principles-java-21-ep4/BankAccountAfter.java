// AFTER LSP: Honest contracts — no child ever lies about what it can do
interface BankAccount {
    void deposit(double amount);
    double balance();
}

interface WithdrawableAccount extends BankAccount {
    void withdraw(double amount);
}

class SavingsAccount implements WithdrawableAccount {
    private double balance;
    public void deposit(double amount) { balance += amount; }
    public void withdraw(double amount) { balance -= amount; }
    public double balance() { return balance; }
}

class FixedDepositAccount implements BankAccount {
    private double balance;
    public void deposit(double amount) { balance += amount; }
    public double balance() { return balance; }
}
