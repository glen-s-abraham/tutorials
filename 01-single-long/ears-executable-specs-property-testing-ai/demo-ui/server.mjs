import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as fc from 'fast-check';
import { calculateCheckout as calculateNaive } from '../src/checkout-naive.mjs';
import { calculateCheckout as calculateGuarded } from '../src/checkout-guarded.mjs';
import { evaluateAgentAction } from '../src/boundary-gate.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4175);

async function runPropertyAudit(mode) {
  const fn = mode === 'naive' ? calculateNaive : calculateGuarded;
  const started = performance.now();

  const checkDiscountCap = await fc.check(
    fc.property(
      fc.integer({ min: 100, max: 500_000 }),
      fc.integer({ min: 1, max: 50 }),
      fc.integer({ min: 0, max: 100 }),
      fc.integer({ min: 0, max: 100 }),
      (unitPriceCents, qty, promoPct, loyaltyPct) => {
        const res = fn({ unitPriceCents, qty, promoPct, loyaltyPct });
        const subtotal = unitPriceCents * qty;
        const minAllowed = subtotal - Math.round((subtotal * 80) / 100);
        return res.totalCents >= 0 && res.totalCents <= subtotal && res.totalCents >= minAllowed;
      }
    ),
    { numRuns: 1000, seed: 20261230 }
  );

  const checkNegativeQty = await fc.check(
    fc.property(
      fc.integer({ min: 100, max: 50_000 }),
      fc.integer({ min: -50, max: 0 }),
      (unitPriceCents, badQty) => {
        try {
          fn({ unitPriceCents, qty: badQty, promoPct: 10 });
          return false;
        } catch {
          return true;
        }
      }
    ),
    { numRuns: 1000, seed: 20261230 }
  );

  const elapsedMs = Number((performance.now() - started).toFixed(1));
  return {
    mode,
    seed: 20261230,
    runsPerProperty: 1000,
    elapsedMs,
    results: [
      {
        id: 'EARS-01/02',
        rule: 'Combined discount capped at 80%; totalCents >= 0',
        failed: checkDiscountCap.failed,
        numRuns: checkDiscountCap.numRuns,
        numShrinks: checkDiscountCap.numShrinks,
        counterexample: checkDiscountCap.counterexample
          ? {
              unitPriceCents: checkDiscountCap.counterexample[0],
              qty: checkDiscountCap.counterexample[1],
              promoPct: checkDiscountCap.counterexample[2],
              loyaltyPct: checkDiscountCap.counterexample[3],
              actualTotalCents: fn({
                unitPriceCents: checkDiscountCap.counterexample[0],
                qty: checkDiscountCap.counterexample[1],
                promoPct: checkDiscountCap.counterexample[2],
                loyaltyPct: checkDiscountCap.counterexample[3],
              }).totalCents,
            }
          : null,
      },
      {
        id: 'EARS-05',
        rule: 'Invalid qty <= 0 rejects with CheckoutInvariantError',
        failed: checkNegativeQty.failed,
        numRuns: checkNegativeQty.numRuns,
        numShrinks: checkNegativeQty.numShrinks,
        counterexample: checkNegativeQty.counterexample
          ? {
              unitPriceCents: checkNegativeQty.counterexample[0],
              qty: checkNegativeQty.counterexample[1],
              actualTotalCents: fn({
                unitPriceCents: checkNegativeQty.counterexample[0],
                qty: checkNegativeQty.counterexample[1],
                promoPct: 10,
              }).totalCents,
            }
          : null,
      },
    ],
  };
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);

  if (req.method === 'GET' && url.pathname === '/') {
    const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html);
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/run-properties') {
    const body = await readJsonBody(req);
    const report = await runPropertyAudit(body.mode === 'naive' ? 'naive' : 'guarded');
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(report));
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/evaluate-gate') {
    const body = await readJsonBody(req);
    const verdict = evaluateAgentAction(body);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(verdict));
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`EARS Spec & Boundary Gate UI listening on http://127.0.0.1:${PORT}`);
});
