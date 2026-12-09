import java.util.Map;

public class RequestMetrics {

    public static void main(String[] args) {
        System.out.println("=== 1. Primitives vs Reference Types ===");
        inspectPrimitivesVsReferences();

        System.out.println("\n=== 2. Local Variable Type Inference (var) ===");
        inspectVarInference();

        System.out.println("\n=== 3. Silent Division & 32-bit Overflow Pitfalls ===");
        inspectNumericPitfalls();
    }

    static void inspectPrimitivesVsReferences() {
        int activeConnections = 42;
        double p95LatencyMs = 128.4;
        boolean circuitClosed = true;

        // Primitives copy the raw value directly
        int snapshotConnections = activeConnections;
        activeConnections = 58;

        // Reference types hold a pointer to an object on the heap
        String expectedRegion = "us-east-1";
        String headerRegion = String.join("-", "us", "east", "1");

        System.out.printf("Connections  : live=%d, snapshot=%d%n", activeConnections, snapshotConnections);
        System.out.printf("Telemetry    : p95=%.1fms, circuitClosed=%b%n", p95LatencyMs, circuitClosed);
        System.out.printf("Region ==    : %b (reference identity)%n", headerRegion == expectedRegion);
        System.out.printf("Region equals: %b (character value)%n", headerRegion.equals(expectedRegion));
    }

    static void inspectVarInference() {
        var serviceName = "checkout-api";
        var maxRetries = 3;
        var slaTargetMs = 250.0;
        var routeTraffic = Map.of("/pay", 12_400, "/refund", 850);

        System.out.println("Service      : " + serviceName + " (" + serviceName.getClass().getSimpleName() + ")");
        System.out.println("Limits       : maxRetries=" + maxRetries + ", slaTargetMs=" + slaTargetMs);
        System.out.println("Routes       : " + routeTraffic.size() + " endpoints, /pay=" + routeTraffic.get("/pay"));
    }

    static void inspectNumericPitfalls() {
        int totalRequests = 200;
        int failedRequests = 15;

        // Pitfall A: int / int truncates before widening to double
        double naiveErrorRate = (failedRequests / totalRequests) * 100;
        double actualErrorRate = ((double) failedRequests / totalRequests) * 100;

        System.out.printf("Naive error rate  : %.1f%% (BUG: 15/200 truncated to 0)%n", naiveErrorRate);
        System.out.printf("Actual error rate : %.1f%%%n", actualErrorRate);

        // Pitfall B: 32-bit signed int max is 2,147,483,647
        int dailyRequests = 50_000_000;
        int billingDays = 60;

        int overflowedTotal = dailyRequests * billingDays;
        long widenedTotal = (long) dailyRequests * billingDays;

        System.out.println("Naive 60d total   : " + overflowedTotal + " (BUG: 32-bit overflow)");
        System.out.println("Safe 60d total    : " + widenedTotal);

        try {
            Math.multiplyExact(dailyRequests, billingDays);
        } catch (ArithmeticException ex) {
            System.out.println("multiplyExact     : caught " + ex.getClass().getSimpleName() + " (" + ex.getMessage() + ")");
        }
    }
}
