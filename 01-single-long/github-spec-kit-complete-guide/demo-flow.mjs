export async function run(page) {
  // 1. Pause briefly on initial loaded SprintDesk Kanban board
  await page.waitForSelector('#task-title-input');
  await page.waitForTimeout(1600);

  // 2. Demonstrate validation guard (blank submit shows inline error from /speckit-clarify)
  await page.click('#add-task-btn');
  await page.waitForTimeout(1400);

  // 3. Create a new high-priority task cleanly
  await page.fill('#task-title-input', '');
  await page.type('#task-title-input', 'Ship /speckit-analyze CI gate', { delay: 55 });
  await page.selectOption('#task-priority-select', 'high');
  await page.waitForTimeout(600);
  await page.click('#add-task-btn');
  await page.waitForTimeout(1800);

  // 4. Advance task: To Do -> In Progress
  const cardSelector = '.task-card[data-title="Ship /speckit-analyze CI gate"]';
  await page.waitForSelector(cardSelector);
  await page.click(`${cardSelector} .btn-move-right`);
  await page.waitForTimeout(1800);

  // 5. Advance task: In Progress -> Done
  await page.click(`${cardSelector} .btn-move-right`);
  await page.waitForTimeout(1800);

  // 6. Reload page to prove full persistence across browser refresh (US3)
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForSelector(`#col-done ${cardSelector}`);
  await page.waitForTimeout(2400);
}
