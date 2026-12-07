import java.util.ArrayList;
import java.util.List;

// 5-line test repository — zero MySQL server, zero mocking library bloat!
public class InMemoryOrderRepo implements OrderRepository {
    public final List<Order> savedOrders = new ArrayList<>();

    @Override
    public void save(Order order) {
        savedOrders.add(order);
    }
}
