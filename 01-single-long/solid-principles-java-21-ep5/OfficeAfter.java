// AFTER ISP: 3 tiny role interfaces — zero dummy methods!
interface Printer { String print(String doc); }
interface Scanner { String scan(); }
interface FaxMachine { void fax(String doc); }

class BasicPrinter implements Printer {
    public String print(String doc) { return "Printed: " + doc; }
}

class AllInOnePrinter implements Printer, Scanner, FaxMachine {
    public String print(String doc) { return "Printed: " + doc; }
    public String scan() { return "Scanned PDF"; }
    public void fax(String doc) { System.out.println("Faxed: " + doc); }
}
