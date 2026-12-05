public class EnvCheck {
    record RuntimeProfile(int featureVersion, String vendor, String osName) {}

    public static void main(String[] args) {
        int feature = Runtime.version().feature();
        var profile = new RuntimeProfile(
            feature,
            System.getProperty("java.vendor", "unknown"),
            System.getProperty("os.name", "unknown")
        );

        String readiness = switch (feature >= 21 ? 1 : 0) {
            case 1 -> "READY: JDK " + profile.featureVersion() + " meets Java 21 LTS requirement";
            default -> "UPGRADE NEEDED: Found JDK " + profile.featureVersion() + ", install JDK 21 LTS";
        };

        System.out.println("Vendor  : " + profile.vendor());
        System.out.println("OS      : " + profile.osName());
        System.out.println("Status  : " + readiness);

        if (feature < 21) {
            System.exit(1);
        }
    }
}
