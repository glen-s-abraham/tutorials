// BEFORE OCP: Every new holiday sale forces edits here
class DiscountCalculatorBefore {

    double calculate(String customerType, double price) {
        if ("REGULAR".equals(customerType)) {
            return price * 0.95;
        } else if ("VIP".equals(customerType)) {
            return price * 0.85;
        }
        // Adding FESTIVAL means cracking open working code again!
        return price;
    }
}
