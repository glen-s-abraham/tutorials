public class MySqlOrderRepo implements OrderRepository {
    @Override
    public void save(Order order) {
        System.out.println("Saved " + order.orderId() + " to production MySQL");
    }
}
