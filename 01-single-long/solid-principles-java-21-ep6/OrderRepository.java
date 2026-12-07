// The final wall socket: abstracts away MySQL forever!
public interface OrderRepository {
    void save(Order order);
}
