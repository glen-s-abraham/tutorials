// BEFORE DIP: LightSwitch is soldered straight to one concrete LedBulb
class LedBulbBefore {
    String turnOn() { return "LED bulb ON"; }
    String turnOff() { return "LED bulb OFF"; }
}

class LightSwitchBefore {
    private final LedBulbBefore bulb = new LedBulbBefore(); // glued forever!

    String flipOn() { return bulb.turnOn(); }
}
