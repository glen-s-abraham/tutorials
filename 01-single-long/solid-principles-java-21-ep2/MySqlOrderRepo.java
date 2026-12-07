public class MySqlOrderRepo {

    public void save(Order order) {
        System.out.println("Saving " + order.orderId() + " to MySQL...");
    }
}
