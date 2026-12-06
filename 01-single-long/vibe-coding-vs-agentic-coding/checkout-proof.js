import assert from 'node:assert/strict';
const db = [{ id: 'usr_42', email: 'sam@gmail.com', credits: 0 }];
const paid = { userId: 'usr_42', receiptEmail: 'sam@work.co', credits: 500 };

// Step 1: Vibe-coded webhook (matches by email alone)
function grantVibe(evt) {
  const user = db.find((u) => u.email === evt.receiptEmail);
  if (user) user.credits += evt.credits;
}
grantVibe(paid);
console.log(`Vibe version: SILENT FAILURE (${db[0].credits} credits)`);

// Step 2: Agentic test gate (catches mismatch -> persistent userId)
try {
  assert.equal(db[0].credits, 500, 'BLOCKED MERGE: email mismatch');
} catch (err) {
  console.log(`Agentic test: ${err.message}`);
}
db.find((u) => u.id === paid.userId).credits += paid.credits;
console.log(`Fixed (userId): PASS -> ${db[0].credits} credits added`);
