import java.net.InetSocketAddress;
import java.net.Socket;

public class MySqlOrderRepo {

    public void save(String orderId, double amount) {
        try (Socket socket = new Socket()) {
            socket.connect(new InetSocketAddress("127.0.0.1", 3306), 250);
        } catch (Exception e) {
            throw new IllegalStateException(
                "MySQL connection failed at 127.0.0.1:3306: " + e.getMessage(),
                e
            );
        }
    }
}
