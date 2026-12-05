import { execFileSync } from "node:child_process"
import { rmSync } from "node:fs"
import { resolve } from "node:path"

const outDir = resolve(".test-dist")
const tscScript = resolve("node_modules", "typescript", "bin", "tsc")

try {
  execFileSync(
    process.execPath,
    [
      tscScript,
      "lib/__tests__/civizer-rules.test.ts",
      "--outDir",
      outDir,
      "--module",
      "commonjs",
      "--moduleResolution",
      "node",
      "--target",
      "ES2022",
      "--esModuleInterop",
      "--skipLibCheck",
    ],
    { stdio: "inherit" },
  )

  execFileSync(process.execPath, ["--test", resolve(outDir, "__tests__", "civizer-rules.test.js")], {
    stdio: "inherit",
  })
} finally {
  rmSync(outDir, { recursive: true, force: true })
}
