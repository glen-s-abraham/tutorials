// AFTER SRP: Java 21 record + 3 small, focused classes
record Student(String name, int score) {}

class GradeCalculator {
    String calculate(Student student) {
        int s = student.score();
        return s >= 90 ? "A" : s >= 75 ? "B" : "C";
    }
}

class StudentRepository {
    void save(Student student) {
        System.out.println("Saved student: " + student.name());
    }
}

class ParentNotifier {
    void emailGrade(String email, Student student, String grade) {
        System.out.println("Sent grade " + grade + " to " + email);
    }
}
