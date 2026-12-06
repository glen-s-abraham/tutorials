const jobs = [
  Promise.resolve('Profile OK'),
  Promise.reject('Billing timeout'),
];
// 1. Promise.all -> 1 error kills all
await Promise.all(jobs)
  .catch((e) => console.log('FAIL:', e));
// 2. allSettled -> isolates failures
const res = await Promise.allSettled(jobs);
const ok = res.filter((r) => r.status === 'fulfilled').length;
console.log(`FIXED: ${ok} ok, ${res.length - ok} failed`);
