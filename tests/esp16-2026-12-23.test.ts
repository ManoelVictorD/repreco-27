// Gate ESP-16 (2026-12-23): cores forcadas com
// cores do sistema e foco visivel.
// Remover o bloco ou uma secao reprova a suite e o CI.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const RAIZ = process.cwd();

describe("ESP-16 2026-12-23", () => {
  it("forced-colors com cores do sistema e foco Highlight", () => {
    const css = readFileSync(join(RAIZ, "src/index.css"), "utf8");
    expect(css).toContain("@media (forced-colors: active)");
    const bloco = css.split("@media (forced-colors: active)")[1];
    for (const cor of ["Canvas", "CanvasText", "Highlight",
      "HighlightText", "ButtonFace", "ButtonText", "LinkText",
      "GrayText"]) {
      expect(bloco, cor).toContain(cor);
    }
    expect(bloco).toContain(":focus-visible");
    expect(bloco).toContain("outline: 3px solid Highlight");
    expect(bloco).not.toContain("forced-color-adjust: none");
  });
});
