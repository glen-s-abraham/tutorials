# Why Promise.all Kills Your Whole API (Node.js 22 Fix)

Companion code for **Code with Glen** (`@CodewithGlen`) YouTube Short:
Proves why one rejected promise inside `Promise.all()` aborts every concurrent request, while `Promise.allSettled()` isolates partial failures so healthy data still renders.

## Run Locally (Node.js 22 LTS)

```bash
node promise-proof.js
```
