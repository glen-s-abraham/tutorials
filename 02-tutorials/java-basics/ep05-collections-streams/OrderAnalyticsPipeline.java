import java.util.ArrayList;
import java.util.Comparator;
import java.util.ConcurrentModificationException;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.Collectors;

public class OrderAnalyticsPipeline {

    record Order(String id, String customerId, String region, String status, long amountCents) {}

    record TopOrderSummary(String id, String region, String formattedAmount) {}

    // 1. Naive trap: mutating a List while iterating throws ConcurrentModificationException
    static String demonstrateNaiveRemovalTrap(List<Order> source) {
        List<Order> mutable = new ArrayList<>(source);
        try {
            for (Order order : mutable) {
                if (!"PAID".equals(order.status())) {
                    mutable.remove(order);
                }
            }
            return "No error";
        } catch (ConcurrentModificationException ex) {
            return "CRASHED -> " + ex.getClass().getSimpleName();
        }
    }

    // 2. Immutable factories: List.of, Set.of, Map.of guard reference data
    static List<Order> sampleOrders() {
        return List.of(
            new Order("ORD-101", "CUST-01", "US-EAST", "PAID",     18_500),
            new Order("ORD-102", "CUST-02", "EU-WEST", "REFUNDED",  6_200),
            new Order("ORD-103", "CUST-03", "US-EAST", "PAID",     42_000),
            new Order("ORD-104", "CUST-99", "AP-SOUTH","PAID",     95_000),
            new Order("ORD-105", "CUST-04", "EU-WEST", "PAID",     27_500),
            new Order("ORD-106", "CUST-05", "AP-SOUTH","FAILED",    9_900),
            new Order("ORD-107", "CUST-06", "EU-WEST", "PAID",     31_000),
            new Order("ORD-108", "CUST-07", "AP-SOUTH","PAID",     14_250)
        );
    }

    // 3. Clean Stream pipeline: filter -> map -> sorted -> toList
    static List<TopOrderSummary> topVerifiedOrders(
        List<Order> orders,
        Set<String> blockedCustomers,
        int limit
    ) {
        return orders.stream()
            .filter(o -> "PAID".equals(o.status()))
            .filter(o -> !blockedCustomers.contains(o.customerId()))
            .sorted(
                Comparator.comparingLong(Order::amountCents)
                    .reversed()
                    .thenComparing(Order::id)
            )
            .limit(limit)
            .map(o -> new TopOrderSummary(o.id(), o.region(), formatUsd(o.amountCents())))
            .toList();
    }

    // 4. Production aggregations: groupingBy + summingLong + net payout with Map.of
    static Map<String, Long> revenueByRegion(List<Order> orders, Set<String> blockedCustomers) {
        return orders.stream()
            .filter(o -> "PAID".equals(o.status()))
            .filter(o -> !blockedCustomers.contains(o.customerId()))
            .collect(Collectors.groupingBy(
                Order::region,
                TreeMap::new,
                Collectors.summingLong(Order::amountCents)
            ));
    }

    static Map<String, Long> countByStatus(List<Order> orders) {
        return orders.stream()
            .collect(Collectors.groupingBy(
                Order::status,
                TreeMap::new,
                Collectors.counting()
            ));
    }

    static String formatUsd(long cents) {
        return String.format("$%,d.%02d", cents / 100, Math.abs(cents % 100));
    }

    public static void main(String[] args) {
        List<Order> orders = sampleOrders();
        Set<String> blockedCustomers = Set.of("CUST-99");
        Map<String, Integer> regionFeeBps = Map.of(
            "US-EAST", 250,
            "EU-WEST", 290,
            "AP-SOUTH", 310
        );

        System.out.println("=== 1. NAIVE FOR-EACH REMOVAL TRAP ===");
        System.out.println("Removing non-PAID in loop : " + demonstrateNaiveRemovalTrap(orders));

        try {
            orders.add(new Order("ORD-999", "CUST-00", "US-EAST", "PAID", 100));
        } catch (UnsupportedOperationException ex) {
            System.out.println("Mutating List.of()        : BLOCKED -> " + ex.getClass().getSimpleName());
        }

        System.out.println("\n=== 2. TOP 3 VERIFIED PAID ORDERS (STREAM PIPELINE) ===");
        List<TopOrderSummary> top3 = topVerifiedOrders(orders, blockedCustomers, 3);
        top3.forEach(s -> System.out.printf("  %-8s | %-8s | %s%n", s.id(), s.region(), s.formattedAmount()));

        System.out.println("\n=== 3. REVENUE & NET PAYOUT BY REGION (GROUPINGBY) ===");
        Map<String, Long> regionalRevenue = revenueByRegion(orders, blockedCustomers);
        regionalRevenue.forEach((region, grossCents) -> {
            int bps = regionFeeBps.getOrDefault(region, 300);
            long feeCents = (grossCents * bps) / 10_000;
            long netCents = grossCents - feeCents;
            System.out.printf(
                "  %-8s | Gross: %-9s | Fee (%d bps): %-6s | Net: %s%n",
                region, formatUsd(grossCents), bps, formatUsd(feeCents), formatUsd(netCents)
            );
        });

        System.out.println("\n=== 4. ORDER COUNT BY STATUS ===");
        countByStatus(orders).forEach((status, count) ->
            System.out.printf("  %-8s : %d%n", status, count)
        );
    }
}
