import java.util.ArrayList;
import java.util.List;

/**
 * Episode 3: Methods, Parameters, Overloading, and Variable Scope (Java 21 LTS)
 * Scenario: Real SaaS Invoice & Payment Billing Helper Service.
 */
public class InvoiceBillingService {

    private int defaultTaxRatePercent = 8;

    // 1. Reusable helper methods with explicit return types and input guards
    public static long calculateFinalCents(long subtotalCents, int discountPercent) {
        if (subtotalCents < 0) {
            throw new IllegalArgumentException("Subtotal cannot be negative");
        }
        if (discountPercent < 0 || discountPercent > 100) {
            throw new IllegalArgumentException("Discount must be 0..100");
        }
        long discountCents = (subtotalCents * discountPercent) / 100;
        return subtotalCents - discountCents;
    }

    public static String formatUsd(long cents) {
        long dollars = cents / 100;
        long remainder = Math.abs(cents % 100);
        return String.format("$%d.%02d", dollars, remainder);
    }

    // 2. Java pass-by-value semantics: primitives vs mutable object references
    public static void tryApplyFlatDiscount(long amountCents) {
        // Reassigns only the local primitive copy; caller variable is unchanged
        amountCents -= 500;
    }

    public static void recordAuditEvent(List<String> auditLog, String event) {
        // Mutates the shared List on the heap via the copied reference
        auditLog.add(event);
    }

    public static void tryResetAuditLog(List<String> auditLog) {
        // Rebinds only the local reference copy; caller still sees original list
        auditLog = new ArrayList<>();
        auditLog.add("WIPED_LOCAL_ONLY");
    }

    // 3. Method overloading with clean telescoping delegation (single source of truth)
    public static String chargeInvoice(String invoiceId, long amountCents) {
        return chargeInvoice(invoiceId, amountCents, "USD", 3);
    }

    public static String chargeInvoice(String invoiceId, long amountCents, String currency) {
        return chargeInvoice(invoiceId, amountCents, currency, 3);
    }

    public static String chargeInvoice(
            String invoiceId,
            long amountCents,
            String currency,
            int maxRetries) {
        if (invoiceId == null || invoiceId.isBlank()) {
            throw new IllegalArgumentException("invoiceId is required");
        }
        if (amountCents <= 0 || maxRetries < 1) {
            throw new IllegalArgumentException("Invalid amount or retry count");
        }
        String formatted = String.format("%d.%02d", amountCents / 100, Math.abs(amountCents % 100));
        return String.format(
                "CHARGED %s | %s %s | maxRetries=%d",
                invoiceId, currency, formatted, maxRetries);
    }

    // 4. Field shadowing bug vs explicit this + tight block scope
    @SuppressWarnings("self-assignment")
    public void buggyUpdateTaxRate(int defaultTaxRatePercent) {
        // BUG: parameter shadows the instance field — assigns parameter to itself!
        defaultTaxRatePercent = defaultTaxRatePercent;
    }

    public void updateTaxRate(int newTaxRatePercent) {
        if (newTaxRatePercent < 0 || newTaxRatePercent > 30) {
            throw new IllegalArgumentException("Tax rate must be 0..30%");
        }
        this.defaultTaxRatePercent = newTaxRatePercent;
    }

    public long computeTaxCents(long netCents, boolean enterpriseTier) {
        int effectiveRate = this.defaultTaxRatePercent;
        if (enterpriseTier) {
            // tierDiscount exists strictly inside this if-block
            int tierDiscount = 2;
            effectiveRate = Math.max(0, effectiveRate - tierDiscount);
        }
        return (netCents * effectiveRate) / 100;
    }

    public int getDefaultTaxRatePercent() {
        return this.defaultTaxRatePercent;
    }

    public static void main(String[] args) {
        System.out.println("=== 1. Reusable Helper Methods & Validation ===");
        long netCents = calculateFinalCents(10_000L, 15);
        System.out.println("Net after 15% off    : " + formatUsd(netCents) + " (" + netCents + " cents)");
        try {
            calculateFinalCents(10_000L, 150);
        } catch (IllegalArgumentException ex) {
            System.out.println("Guard rejected input : " + ex.getMessage());
        }

        System.out.println("\n=== 2. Pass-by-Value: Primitives vs. Object References ===");
        long callerTotal = 10_000L;
        tryApplyFlatDiscount(callerTotal);
        System.out.println("Primitive after call : " + callerTotal + " (unchanged!)");

        List<String> auditLog = new ArrayList<>();
        recordAuditEvent(auditLog, "INVOICE_CREATED");
        recordAuditEvent(auditLog, "PAYMENT_AUTHORIZED");
        System.out.println("List after mutate    : " + auditLog);

        tryResetAuditLog(auditLog);
        System.out.println("List after rebind    : " + auditLog + " (still intact!)");

        System.out.println("\n=== 3. Method Overloading with Telescoping Delegation ===");
        System.out.println("2-arg overload       : " + chargeInvoice("INV-901", netCents));
        System.out.println("3-arg overload       : " + chargeInvoice("INV-902", netCents, "EUR"));
        System.out.println("4-arg overload       : " + chargeInvoice("INV-903", netCents, "GBP", 5));

        System.out.println("\n=== 4. Field Shadowing Bug vs. Clean Scope ===");
        InvoiceBillingService billing = new InvoiceBillingService();
        System.out.println("Initial tax rate     : " + billing.getDefaultTaxRatePercent() + "%");

        billing.buggyUpdateTaxRate(10);
        System.out.println("After buggy shadow   : " + billing.getDefaultTaxRatePercent() + "% (BUG: stayed 8%!)");

        billing.updateTaxRate(10);
        System.out.println("After clean update   : " + billing.getDefaultTaxRatePercent() + "%");

        long standardTax = billing.computeTaxCents(netCents, false);
        long enterpriseTax = billing.computeTaxCents(netCents, true);
        System.out.println("Standard tax (10%)   : " + formatUsd(standardTax));
        System.out.println("Enterprise tax (8%)  : " + formatUsd(enterpriseTax));
    }
}
