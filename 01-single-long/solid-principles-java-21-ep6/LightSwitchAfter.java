// AFTER DIP: Constructor Injection plugs any Switchable into LightSwitch!
interface Switchable {
    String turnOn();
    String turnOff();
}

class LedBulb implements Switchable {
    public String turnOn() { return "LED bulb ON"; }
    public String turnOff() { return "LED bulb OFF"; }
}

class SmartFan implements Switchable {
    public String turnOn() { return "Smart fan spinning"; }
    public String turnOff() { return "Smart fan stopped"; }
}

class LightSwitch {
    private final Switchable device;

    LightSwitch(Switchable device) { // Constructor Injection!
        this.device = device;
    }

    String flipOn() { return device.turnOn(); }
}
