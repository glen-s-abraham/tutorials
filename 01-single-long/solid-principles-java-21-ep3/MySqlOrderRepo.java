public class MySqlOrderRepo {
    public void save(Order order) {
        System.out.println("Saved order " + order.orderId() + " to MySQL");
    }
}
