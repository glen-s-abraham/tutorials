import subprocess, sys

name = sys.argv[1]
cmd = f"wc -l {name}"
res = subprocess.run(
    cmd, shell=True, text=True,
    capture_output=True)
print(res.stdout.strip())
