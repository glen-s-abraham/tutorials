import subprocess, sys

name = sys.argv[1]
res = subprocess.run(
    ["wc", "-l", "--", name],
    text=True, capture_output=True)
msg = (res.stdout or res.stderr).strip()
print(f"rc={res.returncode}: {msg}")
