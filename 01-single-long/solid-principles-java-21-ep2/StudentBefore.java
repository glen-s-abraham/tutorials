// BEFORE SRP: 3 unrelated jobs jammed into 1 Student class
public class StudentBefore {
    private final String name;
    private final int score;

    public StudentBefore(String name, int score) {
        this.name = name;
        this.score = score;
    }

    public String calculateGrade() {          // Job 1: Academic rule
        return score >= 90 ? "A" : score >= 75 ? "B" : "C";
    }

    public void saveToDatabase() {            // Job 2: Storage rule
        System.out.println("INSERT INTO students VALUES: " + name);
    }

    public void emailParents(String email) {  // Job 3: Notification rule
        System.out.println("Emailing " + email + " for " + name);
    }
}
