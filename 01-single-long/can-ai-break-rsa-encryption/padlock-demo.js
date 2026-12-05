import { performance } from 'node:perf_hooks';

// Everyday padlock proof: locking (multiplying) is instant;
// reversing a public lock number into its two secret primes gets hard fast.
function lockTwoSecretPrimes(secretA, secretB) {
  const start = performance.now();
  const publicPadlock = secretA * secretB;
  return { publicPadlock, lockMs: (performance.now() - start).toFixed(4) };
}

function tryGuessingSecretKey(publicPadlock) {
  const start = performance.now();
  for (let guess = 3n; guess * guess <= publicPadlock; guess += 2n) {
    if (publicPadlock % guess === 0n) {
      return { found: guess, guessMs: (performance.now() - start).toFixed(2) };
    }
  }
  return { found: null, guessMs: (performance.now() - start).toFixed(2) };
}

const examples = [
  { label: 'Tiny 6-digit lock', a: 1009n, b: 1013n },
  { label: 'Medium 12-digit lock', a: 1000003n, b: 1000033n },
  { label: 'Bigger 15-digit lock', a: 10000019n, b: 10000079n },
];

for (const item of examples) {
  const { publicPadlock, lockMs } = lockTwoSecretPrimes(item.a, item.b);
  const { found, guessMs } = tryGuessingSecretKey(publicPadlock);
  console.log(`${item.label}: lock=${lockMs}ms | reverse-guess=${guessMs}ms (secret=${found})`);
}
console.log('Real RSA-2048 uses a 617-digit lock: instant to snap shut, impossible to brute-force.');
