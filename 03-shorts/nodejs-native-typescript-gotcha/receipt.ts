type Order = { id: string; total: number };

function receipt(o: Order): string {
  return `${o.id}: $${o.total.toFixed(2)}`;
}

const out = receipt({ id: "ORD-7", total: 49.5 });
console.log("NATIVE TS OK ->", out);
