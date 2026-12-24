import java.time.Duration;
import java.util.Objects;
import java.util.function.LongSupplier;
import java.util.function.Supplier;

public final class CircuitBreaker {

    public enum State {
        CLOSED,
        OPEN,
        HALF_OPEN
    }

    public sealed interface CallResult<T>
            permits CallResult.Success, CallResult.Failure, CallResult.ShortCircuited {

        record Success<T>(T value, State state) implements CallResult<T> {}

        record Failure<T>(String reason, State state) implements CallResult<T> {}

        record ShortCircuited<T>(long retryAfterMs, State state) implements CallResult<T> {}
    }

    private final int failureThreshold;
    private final long openDurationNanos;
    private final int halfOpenSuccessThreshold;
    private final LongSupplier nanoClock;

    private State state = State.CLOSED;
    private int consecutiveFailures = 0;
    private int consecutiveHalfOpenSuccesses = 0;
    private long openedAtNanos = 0L;
    private boolean halfOpenProbeInFlight = false;

    public CircuitBreaker(
            int failureThreshold,
            Duration openDuration,
            int halfOpenSuccessThreshold,
            LongSupplier nanoClock) {
        if (failureThreshold < 1) {
            throw new IllegalArgumentException("failureThreshold must be >= 1");
        }
        if (halfOpenSuccessThreshold < 1) {
            throw new IllegalArgumentException("halfOpenSuccessThreshold must be >= 1");
        }
        Objects.requireNonNull(openDuration, "openDuration is required");
        if (openDuration.isNegative() || openDuration.isZero()) {
            throw new IllegalArgumentException("openDuration must be positive");
        }
        this.failureThreshold = failureThreshold;
        this.openDurationNanos = openDuration.toNanos();
        this.halfOpenSuccessThreshold = halfOpenSuccessThreshold;
        this.nanoClock = Objects.requireNonNull(nanoClock, "nanoClock is required");
    }

    public CircuitBreaker(int failureThreshold, Duration openDuration, int halfOpenSuccessThreshold) {
        this(failureThreshold, openDuration, halfOpenSuccessThreshold, System::nanoTime);
    }

    public <T> CallResult<T> execute(Supplier<T> downstreamCall) {
        long retryAfterMs = tryAcquirePermission();
        if (retryAfterMs >= 0L) {
            return new CallResult.ShortCircuited<>(retryAfterMs, currentState());
        }

        // Execute the slow I/O call OUTSIDE the synchronized monitor.
        try {
            T value = downstreamCall.get();
            State nextState = onSuccess();
            return new CallResult.Success<>(value, nextState);
        } catch (RuntimeException ex) {
            State nextState = onFailure();
            return new CallResult.Failure<>(ex.getMessage(), nextState);
        }
    }

    public synchronized State currentState() {
        if (state == State.OPEN && elapsedSinceOpenNanos() >= openDurationNanos) {
            return State.HALF_OPEN;
        }
        return state;
    }

    private synchronized long tryAcquirePermission() {
        if (state == State.CLOSED) {
            return -1L;
        }

        if (state == State.OPEN) {
            long remainingNanos = openDurationNanos - elapsedSinceOpenNanos();
            if (remainingNanos > 0L) {
                return Math.max(1L, (remainingNanos + 999_999L) / 1_000_000L);
            }
            state = State.HALF_OPEN;
            consecutiveHalfOpenSuccesses = 0;
            halfOpenProbeInFlight = true;
            return -1L;
        }

        // HALF_OPEN: allow only one canary probe at a time to block thundering herds.
        if (halfOpenProbeInFlight) {
            return 1_000L;
        }
        halfOpenProbeInFlight = true;
        return -1L;
    }

    private synchronized State onSuccess() {
        if (state == State.HALF_OPEN) {
            halfOpenProbeInFlight = false;
            consecutiveHalfOpenSuccesses++;
            if (consecutiveHalfOpenSuccesses >= halfOpenSuccessThreshold) {
                state = State.CLOSED;
                consecutiveFailures = 0;
                consecutiveHalfOpenSuccesses = 0;
            }
            return state;
        }

        consecutiveFailures = 0;
        return state;
    }

    private synchronized State onFailure() {
        if (state == State.HALF_OPEN) {
            halfOpenProbeInFlight = false;
            tripOpen();
            return state;
        }

        consecutiveFailures++;
        if (consecutiveFailures >= failureThreshold) {
            tripOpen();
        }
        return state;
    }

    private void tripOpen() {
        state = State.OPEN;
        openedAtNanos = nanoClock.getAsLong();
        consecutiveHalfOpenSuccesses = 0;
    }

    private long elapsedSinceOpenNanos() {
        return nanoClock.getAsLong() - openedAtNanos;
    }
}
