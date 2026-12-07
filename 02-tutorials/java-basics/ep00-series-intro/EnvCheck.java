public class EnvCheck {

    // Java 21 record: concise, immutable model for a backend runtime probe
    record RuntimeProbe(String service, int javaFeature, String vendor, boolean ltsReady) {}

    public static void main(String[] args) {
        int feature = Runtime.version().feature();
        String vendor = System.getProperty("java.vendor", "unknown");
        var probe = new RuntimeProbe("order-metrics-api", feature, vendor, feature >= 21);

        String status = switch (probe.ltsReady() ? "READY" : "UPGRADE") {
            case "READY" -> "OK: Java " + probe.javaFeature() + " LTS toolchain verified";
            default -> "WARN: Upgrade to Java 21 LTS before continuing";
        };

        System.out.println("Service : " + probe.service());
        System.out.println("Runtime : Java " + probe.javaFeature() + " (" + probe.vendor() + ")");
        System.out.println("Status  : " + status);
    }
}
