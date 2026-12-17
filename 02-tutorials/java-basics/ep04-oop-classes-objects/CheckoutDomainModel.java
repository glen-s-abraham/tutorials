import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

public class CheckoutDomainModel {

    // 1. Naive mutable class: public fields, leaked internals
    static class LeakyOrder {
        public long totalCents;
        public List<String> lineItems = new ArrayList<>();
    }

    // 2. Encapsulated class: private state, guarded mutation
    static final class ShoppingCart {
        private final String customerId;
        private final List<String> skus = new ArrayList<>();
        private long subtotalCents;

        ShoppingCart(String customerId) {
            this.customerId = Objects.requireNonNull(customerId, "customerId");
        }

        void addItem(String sku, long priceCents) {
            if (priceCents <= 0) {
                throw new IllegalArgumentException("Price must be positive: " + priceCents);
            }
            skus.add(sku);
            subtotalCents += priceCents;
        }

        List<String> skus() {
            return List.copyOf(skus);
        }

        long subtotalCents() {
            return subtotalCents;
        }
    }

    // 3. Record with compact-constructor invariants
    record Money(long cents, String currency) {
        Money {
            if (cents < 0) {
                throw new IllegalArgumentException("Amount cannot be negative: " + cents);
            }
            Objects.requireNonNull(currency, "currency");
            currency = currency.toUpperCase();
            if (currency.length() != 3) {
                throw new IllegalArgumentException("Currency must be a 3-letter ISO code: " + currency);
            }
        }

        Money plus(Money other) {
            if (!currency.equals(other.currency)) {
                throw new IllegalArgumentException("Currency mismatch: " + currency + " vs " + other.currency);
            }
            return new Money(cents + other.cents, currency);
        }
    }

    record OrderSnapshot(String orderId, Money total, List<String> skus) {
        OrderSnapshot {
            skus = List.copyOf(skus);
        }
    }

    // 4. Sealed interface + records = a closed set of payment outcomes
    sealed interface PaymentResult permits Approved, Declined, RequiresAction {}

    record Approved(String authCode, Money captured) implements PaymentResult {}

    record Declined(String reason, boolean retryable) implements PaymentResult {}

    record RequiresAction(String redirectPath) implements PaymentResult {}

    static String describe(PaymentResult result) {
        return switch (result) {
            case Approved(String code, Money captured) -> "APPROVED  auth=" + code + " captured=" + format(captured);
            case Declined(String reason, boolean retryable) when retryable -> "DECLINED  retry later: " + reason;
            case Declined(String reason, boolean retryable) -> "DECLINED  final: " + reason;
            case RequiresAction(String path) -> "ACTION    3-D Secure step at " + path;
        };
    }

    static String format(Money money) {
        return String.format("%s %d.%02d", money.currency(), money.cents() / 100, money.cents() % 100);
    }

    public static void main(String[] args) {
        System.out.println("=== 1. Naive Mutable Class: Leaked State ===");
        LeakyOrder leaky = new LeakyOrder();
        leaky.totalCents = 12_000;
        leaky.lineItems.add("SKU-KEYBOARD");
        List<String> aliased = leaky.lineItems;
        aliased.add("SKU-FREE-LAPTOP");
        leaky.totalCents = -500;
        System.out.println("Line items     : " + leaky.lineItems + " (caller injected an item!)");
        System.out.println("Total          : " + leaky.totalCents + " cents (negative total accepted!)");

        System.out.println();
        System.out.println("=== 2. Encapsulated Class: Guarded State ===");
        ShoppingCart cart = new ShoppingCart("cust-77");
        cart.addItem("SKU-KEYBOARD", 12_000);
        cart.addItem("SKU-MOUSE", 4_500);
        try {
            cart.skus().add("SKU-FREE-LAPTOP");
        } catch (UnsupportedOperationException e) {
            System.out.println("Copy rejected  : UnsupportedOperationException");
        }
        try {
            cart.addItem("SKU-HACK", -500);
        } catch (IllegalArgumentException e) {
            System.out.println("Guard rejected : " + e.getMessage());
        }
        System.out.println("Cart SKUs      : " + cart.skus());
        System.out.println("Subtotal       : " + cart.subtotalCents() + " cents");

        System.out.println();
        System.out.println("=== 3. Records + Compact Constructor Invariants ===");
        Money first = new Money(8_500, "usd");
        Money second = new Money(8_500, "USD");
        System.out.println("toString       : " + first);
        System.out.println("equals         : " + first.equals(second) + " (same hashCode: " + (first.hashCode() == second.hashCode()) + ")");
        System.out.println("plus           : " + first.plus(new Money(1_500, "USD")) + " (first is still " + first.cents() + ")");
        try {
            new Money(-1, "USD");
        } catch (IllegalArgumentException e) {
            System.out.println("Invariant      : " + e.getMessage());
        }
        try {
            new Money(100, "DOLLARS");
        } catch (IllegalArgumentException e) {
            System.out.println("Invariant      : " + e.getMessage());
        }
        List<String> skus = new ArrayList<>(List.of("SKU-KEYBOARD", "SKU-MOUSE"));
        OrderSnapshot snapshot = new OrderSnapshot("ord-1042", new Money(16_500, "USD"), skus);
        skus.add("SKU-FREE-LAPTOP");
        System.out.println("Snapshot SKUs  : " + snapshot.skus() + " (defensive copy held!)");

        System.out.println();
        System.out.println("=== 4. Sealed Interface + Record Patterns ===");
        List<PaymentResult> results = List.of(
                new Approved("AUTH-5521", new Money(16_500, "USD")),
                new Declined("insufficient_funds", true),
                new Declined("card_reported_stolen", false),
                new RequiresAction("/checkout/3ds/ord-1042"));
        for (PaymentResult result : results) {
            System.out.println(describe(result));
        }
    }
}
