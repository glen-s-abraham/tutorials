public class MySqlOrderRepo {
    public void save(Order order) {
        System.out.println("Saved " + order.orderId() + " to MySQL");
    }
}
