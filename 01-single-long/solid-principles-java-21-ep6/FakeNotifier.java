import java.util.ArrayList;
import java.util.List;

public class FakeNotifier implements OrderNotifier {
    public final List<String> sentMessages = new ArrayList<>();

    @Override
    public void notifyCustomer(String recipient, String message) {
        sentMessages.add(recipient + ": " + message);
    }
}
