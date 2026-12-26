export async function run(page, { stepPauseMs = 1250, markStep }) {
  await markStep('1. Send notes on Telegram (0 open ports)');
  await page.click('#btn-note1');
  await page.waitForTimeout(Math.round(stepPauseMs * 0.55));
  await page.click('#btn-note2');
  await page.waitForTimeout(Math.round(stepPauseMs * 0.8));

  await markStep('2. Docker n8n runs custom AGY node');
  await page.click('#btn-build');
  await page.waitForTimeout(Math.round(stepPauseMs * 1.15));

  await markStep('3. Tap Edit -> resumes exact session');
  const editBtns = page.locator('.kb-btn.edit');
  await editBtns.last().click();
  await page.waitForTimeout(Math.round(stepPauseMs * 0.5));
  await page.click('#btn-revise');
  await page.waitForTimeout(Math.round(stepPauseMs * 1.1));

  await markStep('4. Tap Post -> SHA-256 zero-drift publish');
  const postBtns = page.locator('.kb-btn.post');
  await postBtns.last().click();
  await page.waitForTimeout(Math.round(stepPauseMs * 0.9));
}
