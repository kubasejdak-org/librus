import { execSync } from "node:child_process";
import { rmSync } from "node:fs";
import path from "node:path";

// Builds two distinguishable versions of the same tree to exercise the update flow.
export default function globalSetup() {
  const root = path.resolve(import.meta.dirname, "..");
  rmSync(path.join(root, ".e2e-builds"), { recursive: true, force: true });
  for (const id of ["A", "B"]) {
    execSync("pnpm exec vite build", {
      cwd: root,
      stdio: "inherit",
      env: { ...process.env, BUILD_ID: `e2e-build-${id}`, BUILD_OUT_DIR: `.e2e-builds/${id}` },
    });
  }
}
