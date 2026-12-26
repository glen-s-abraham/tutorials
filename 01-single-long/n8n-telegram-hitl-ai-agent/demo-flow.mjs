export async function run(page, { stepPauseMs = 1900, markStep }) {
  await markStep('COLLECTING: Batch Telegram notes behind NAT');
  await page.click('#btn-note1');
  await page.waitForTimeout(Math.round(stepPauseMs * 0.7));
  await page.click('#btn-note2');
  await page.waitForTimeout(stepPauseMs);

  await markStep('BUILDING: n8n calls host bridge with Bearer auth');
  await page.click('#btn-build');
  await page.waitForTimeout(Math.round(stepPauseMs * 1.4));

  await markStep('REVISING: Tap Edit & resume exact conversationId');
  const editBtns = page.locator('.kb-btn.edit');
  await editBtns.last().click();
  await page.waitForTimeout(Math.round(stepPauseMs * 0.6));
  await page.click('#btn-revise');
  await page.waitForTimeout(Math.round(stepPauseMs * 1.4));

  await markStep('PUBLISHED: SHA-256 WYSIWYG lock verified');
  const postBtns = page.locator('.kb-btn.post');
  await postBtns.last().click();
  await page.waitForTimeout(Math.round(stepPauseMs * 1.3));
}
