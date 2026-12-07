// AFTER OCP: Plug in new rules with ZERO edits to the calculator
interface DiscountRule {
    double apply(double price);
}

class RegularDiscount implements DiscountRule {
    public double apply(double price) { return price * 0.95; }
}

class VipDiscount implements DiscountRule {
    public double apply(double price) { return price * 0.85; }
}

// Brand-new holiday rule — zero edits to existing classes!
class FestivalDiscount implements DiscountRule {
    public double apply(double price) { return price * 0.80; }
}

class CleanDiscountCalculator {
    double calculate(DiscountRule rule, double price) {
        return rule.apply(price);
    }
}
