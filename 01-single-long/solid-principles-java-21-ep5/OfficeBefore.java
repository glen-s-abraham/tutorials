// BEFORE ISP: Fat OfficeMachine forces BasicPrinter into fake methods
interface OfficeMachine {
    String print(String doc);
    String scan();
    void fax(String doc);
}

class BasicPrinterBefore implements OfficeMachine {
    public String print(String doc) { return "Printing: " + doc; }
    public String scan() { throw new UnsupportedOperationException("No scanner"); }
    public void fax(String doc) { /* do nothing */ }
}
