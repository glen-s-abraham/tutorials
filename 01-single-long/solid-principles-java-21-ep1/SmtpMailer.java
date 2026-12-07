import java.net.InetSocketAddress;
import java.net.Socket;

public class SmtpMailer {

    public void send(String to, String subject, String body) {
        try (Socket socket = new Socket()) {
            socket.connect(new InetSocketAddress("127.0.0.1", 2525), 250);
        } catch (Exception e) {
            throw new IllegalStateException(
                "SMTP connection failed at 127.0.0.1:2525: " + e.getMessage(),
                e
            );
        }
    }
}
