# Sample models: (name, intelligence_score, cost_per_task_usd)
models = [
    ("Local-Small-8B", 68, 0.002),
    ("Legacy-Cloud-A", 74, 0.025),  # Dominated by Mid-Pareto-Pro
    ("Mid-Pareto-Pro", 82, 0.012),
    ("Overpriced-Mid", 80, 0.045),  # Dominated by Mid-Pareto-Pro
    ("Reasoning-Plus", 90, 0.035),
    ("Frontier-Max",   95, 0.090),
]

def pareto_frontier(candidates):
    results = []
    for name, score, cost in candidates:
        dominated = any(
            (s >= score and c <= cost) and (s > score or c < cost)
            for _, s, c in candidates
        )
        results.append((name, score, cost, "DOMINATED (skip)" if dominated else "OPTIMAL"))
    return results

for name, score, cost, status in pareto_frontier(models):
    print(f"{name:16s} | score={score:2d} | cost=${cost:.3f} | {status}")
