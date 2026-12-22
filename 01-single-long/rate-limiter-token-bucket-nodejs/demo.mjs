import {
  FixedWindowLimiter,
  TokenBucket,
  ApiKeyRateLimiter,
} from './rate-limiter.mjs';

const secToNs = (sec) => BigInt(Math.round(sec * 1_000_000_000));

function createManualClock(startSec = 0) {
  let currentNs = secToNs(startSec);
  return {
    nowNs: () => currentNs,
    setSec: (sec) => {
      currentNs = secToNs(sec);
    },
    advanceSec: (deltaSec) => {
      currentNs += secToNs(deltaSec);
    },
  };
}

console.log('=== Node.js Rate Limiter Proof (10 req / 10s quota) ===');
console.log(`Runtime: Node ${process.version}\n`);

// 1. Boundary Burst Attack: 10 reqs at t=9.8s + 10 reqs at t=10.1s (20 reqs in 0.3s)
const clock1 = createManualClock(9.8);
const fixed = new FixedWindowLimiter({
  limit: 10,
  windowSec: 10,
  nowNs: clock1.nowNs,
});
const bucket = new TokenBucket({
  capacity: 10,
  refillRatePerSec: 1,
  nowNs: clock1.nowNs,
});

let fixedAllowed = 0;
let bucketAllowed = 0;
let lastBucketReject = null;

for (let i = 0; i < 10; i += 1) {
  if (fixed.consume().allowed) fixedAllowed += 1;
  if (bucket.consume().allowed) bucketAllowed += 1;
}

clock1.setSec(10.1); // Cross the 10.0s boundary just 300ms later
for (let i = 0; i < 10; i += 1) {
  if (fixed.consume().allowed) fixedAllowed += 1;
  const res = bucket.consume();
  if (res.allowed) bucketAllowed += 1;
  else lastBucketReject = res;
}

console.log('[Test 1] Boundary Burst (10 reqs @ 9.8s + 10 reqs @ 10.1s = 20 in 0.3s)');
console.log(`  FixedWindowLimiter : ${fixedAllowed}/20 ALLOWED  (2.0x limit breach!)`);
console.log(
  `  TokenBucket        : ${bucketAllowed}/20 ALLOWED, ${20 - bucketAllowed} REJECTED (HTTP 429, Retry-After: ${lastBucketReject.retryAfterSec}s)\n`
);

// 2. Smooth Continuous Refill after exhaustion
clock1.advanceSec(3.5); // t = 13.6s -> refills 3.5 tokens
let refillAllowed = 0;
let fourthDecision = null;
for (let i = 0; i < 4; i += 1) {
  const res = bucket.consume();
  if (res.allowed) refillAllowed += 1;
  else fourthDecision = res;
}

console.log('[Test 2] Smooth Refill (+3.5s elapsed -> 0.3 carry + 3.5 refilled = 3.8 tokens)');
console.log(
  `  4 requests sent    : ${refillAllowed} ALLOWED, ${4 - refillAllowed} REJECTED (remaining=${fourthDecision.remaining}, Retry-After=${fourthDecision.retryAfterSec}s)\n`
);

// 3. Multi-Tenant API Key Isolation & Idle Pruning
const clock2 = createManualClock(0);
const gateway = new ApiKeyRateLimiter({
  capacity: 3,
  refillRatePerSec: 0.5,
  nowNs: clock2.nowNs,
});

for (let i = 0; i < 3; i += 1) gateway.check('acme_checkout_prod');
const acme4th = gateway.check('acme_checkout_prod');
const northstar1st = gateway.check('northstar_billing_prod');

const beforePrune = gateway.buckets.size;
clock2.advanceSec(3600);
const pruned = gateway.pruneIdle(1800);
const afterPrune = gateway.buckets.size;

console.log('[Test 3] Per-API-Key Isolation & Memory Pruning (cap=3, refill=0.5/s)');
console.log(
  `  acme_checkout_prod (4th req)   : allowed=${acme4th.allowed} (HTTP 429, Retry-After=${acme4th.retryAfterSec}s)`
);
console.log(
  `  northstar_billing_prod (1st)   : allowed=${northstar1st.allowed} (HTTP 200, remaining=${northstar1st.remaining})`
);
console.log(
  `  Idle prune (>1800s inactive)   : evicted=${pruned}, activeBuckets=${beforePrune} -> ${afterPrune}`
);
