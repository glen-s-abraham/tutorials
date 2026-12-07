# Node.js Runs TypeScript Natively Now (1 Gotcha!) #Shorts

Docker-verified Node.js 22 LTS (`v22.23.5`) proof showing native `.ts` type-stripping with zero flags or build tools, plus the `enum` strip-only gotcha (`ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`).

```bash
docker run --rm --network none -v "$(pwd):/workspace" -w /workspace node:22-alpine sh /workspace/run.sh
```
