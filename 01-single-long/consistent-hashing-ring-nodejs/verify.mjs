import assert from 'node:assert/strict';
import { ModuloRouter, ConsistentHashRing } from './hash-ring.mjs';

const INITIAL_NODES = [
  'cache-us-east-1',
  'cache-us-east-2',
  'cache-us-east-3',
  'cache-us-east-4',
];

const KEY_COUNT = 10_000;
const KEYS = Array.from(
  { length: KEY_COUNT },
  (_, i) => `session:acct-${String(i).padStart(5, '0')}`
);

function mapKeys(router) {
  return KEYS.map((key) => router.getNode(key));
}

function countRemapped(before, after) {
  let moved = 0;
  for (let i = 0; i < before.length; i += 1) {
    if (before[i] !== after[i]) moved += 1;
  }
  return moved;
}

function pct(count) {
  return `${((count / KEY_COUNT) * 100).toFixed(2)}%`;
}

function distributionStats(assignments, nodes) {
  const counts = Object.fromEntries(nodes.map((n) => [n, 0]));
  for (const node of assignments) counts[node] += 1;
  const shares = nodes.map((n) => (counts[n] / KEY_COUNT) * 100);
  const min = Math.min(...shares);
  const max = Math.max(...shares);
  return { counts, min, max, spread: max - min };
}

console.log(`=== Consistent Hashing Verification (Node ${process.version}, ${KEY_COUNT} keys) ===`);

// Test 1: Scale Out (4 -> 5 nodes)
const modScale = new ModuloRouter(INITIAL_NODES);
const ringScale = new ConsistentHashRing({ virtualNodes: 150 });
INITIAL_NODES.forEach((n) => ringScale.addNode(n));

const modBeforeScale = mapKeys(modScale);
const ringBeforeScale = mapKeys(ringScale);

modScale.addNode('cache-us-east-5');
ringScale.addNode('cache-us-east-5');

const modScaleMoved = countRemapped(modBeforeScale, mapKeys(modScale));
const ringScaleMoved = countRemapped(ringBeforeScale, mapKeys(ringScale));

console.log('\n[Test 1] Scale Out (4 -> 5 nodes | Ideal Remap: 20.00%)');
console.log(`  ModuloRouter       : ${modScaleMoved}/${KEY_COUNT} remapped (${pct(modScaleMoved)})`);
console.log(`  ConsistentHashRing : ${ringScaleMoved}/${KEY_COUNT} remapped (${pct(ringScaleMoved)})`);

assert.ok(modScaleMoved > 7500, 'Modulo router should remap >75% on 4->5');
assert.ok(ringScaleMoved < 2500, 'Consistent ring should remap close to ~20% on 4->5');

// Test 2: Node Crash / Removal (4 -> 3 nodes)
const modCrash = new ModuloRouter(INITIAL_NODES);
const ringCrash = new ConsistentHashRing({ virtualNodes: 150 });
INITIAL_NODES.forEach((n) => ringCrash.addNode(n));

const modBeforeCrash = mapKeys(modCrash);
const ringBeforeCrash = mapKeys(ringCrash);

modCrash.removeNode('cache-us-east-2');
ringCrash.removeNode('cache-us-east-2');

const modCrashMoved = countRemapped(modBeforeCrash, mapKeys(modCrash));
const ringCrashMoved = countRemapped(ringBeforeCrash, mapKeys(ringCrash));

console.log('\n[Test 2] Node Crash (drop cache-us-east-2 | Ideal Remap: 25.00%)');
console.log(`  ModuloRouter       : ${modCrashMoved}/${KEY_COUNT} remapped (${pct(modCrashMoved)})`);
console.log(`  ConsistentHashRing : ${ringCrashMoved}/${KEY_COUNT} remapped (${pct(ringCrashMoved)})`);

assert.ok(modCrashMoved > 7000, 'Modulo router should remap >70% on 4->3');
assert.ok(ringCrashMoved < 3000, 'Consistent ring should remap close to ~25% on 4->3');

// Test 3: Virtual Nodes Load Distribution (vnodes=1 vs vnodes=150)
const ringNoVnodes = new ConsistentHashRing({ virtualNodes: 1 });
INITIAL_NODES.forEach((n) => ringNoVnodes.addNode(n));

const skewV1 = distributionStats(mapKeys(ringNoVnodes), INITIAL_NODES);
const skewV150 = distributionStats(ringBeforeScale, INITIAL_NODES);

console.log('\n[Test 3] Shard Balance Across 4 Nodes (Ideal Share: 25.00% each)');
console.log(
  `  vnodes=1   -> min=${skewV1.min.toFixed(2)}%  max=${skewV1.max.toFixed(2)}%  spread=${skewV1.spread.toFixed(2)} pts`
);
console.log(
  `  vnodes=150 -> min=${skewV150.min.toFixed(2)}%  max=${skewV150.max.toFixed(2)}%  spread=${skewV150.spread.toFixed(2)} pts`
);

assert.ok(skewV150.spread < skewV1.spread, '150 vnodes must reduce shard skew dramatically');
assert.ok(skewV150.spread < 8, '150 vnodes spread should stay tight');

// Test 4: Weighted Node Capacity (2x RAM shard gets weight=2)
const ringWeighted = new ConsistentHashRing({ virtualNodes: 150 });
ringWeighted.addNode('cache-us-east-1', 1);
ringWeighted.addNode('cache-us-east-2', 1);
ringWeighted.addNode('cache-us-east-3', 1);
ringWeighted.addNode('cache-us-east-4', 2); // 2x RAM -> 300 vnodes (ideal 40%)

const weightedStats = distributionStats(mapKeys(ringWeighted), INITIAL_NODES);
const heavyShare = (weightedStats.counts['cache-us-east-4'] / KEY_COUNT) * 100;

console.log('\n[Test 4] Weighted Shards (cache-us-east-4 weight=2 -> Ideal: 40.00%)');
console.log(`  cache-us-east-4 (2x RAM): ${weightedStats.counts['cache-us-east-4']}/${KEY_COUNT} keys (${heavyShare.toFixed(2)}%)`);

assert.ok(heavyShare > 36 && heavyShare < 44, '2x weighted node should hold ~40% of keys');
console.log('\nALL ASSERTIONS PASSED.');
