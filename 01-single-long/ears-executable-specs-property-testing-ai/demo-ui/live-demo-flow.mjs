export default async function runInteractiveDemo({ demo }) {
  await demo.wait(500, { zoom: 1.0, label: 'overview' });

  // 1. Trigger naive falsification & shrinking
  await demo.click('#btn-run-naive', { zoom: 1.15, label: 'run-naive', pauseAfterMs: 1400 });
  await demo.focus('#pbt-results', { zoom: 1.18, label: 'inspect-naive-fail' });
  await demo.wait(1400, { zoom: 1.18, label: 'hold-naive-counterexample' });

  // 2. Trigger guarded checkout passing 1,000 runs
  await demo.click('#btn-run-guarded', { zoom: 1.15, label: 'run-guarded', pauseAfterMs: 1400 });
  await demo.wait(1200, { zoom: 1.15, label: 'hold-guarded-pass' });

  // 3. Demonstrate Tier 3 BLOCK -> Tier 2 REVIEW -> Tier 1 ALLOW
  await demo.click('#btn-tier3', { zoom: 1.16, label: 'tier3-block', pauseAfterMs: 1600 });
  await demo.click('#btn-tier2', { zoom: 1.16, label: 'tier2-review', pauseAfterMs: 1400 });
  await demo.click('#btn-tier1', { zoom: 1.16, label: 'tier1-allow', pauseAfterMs: 1600 });

  await demo.zoomOut({ durationMs: 400, label: 'final-overview' });
  await demo.wait(800, { zoom: 1.0, label: 'end-hold' });
}
