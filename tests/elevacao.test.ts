// elevacao.test.ts — onda 2 (16/12/2026): frescor das alíquotas,
// snapshot do cálculo, performance da reprecificação em lote.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { aliquotaEfetivaNovaPct, reprecificar } from "../src/lib/calc";

const aliquotas = JSON.parse(readFileSync("src/data/aliquotas.json", "utf8"));

describe("elevação onda 2", () => {
  it("frescor: alíquotas revisadas há no máximo 90 dias", () => {
    const idade = (Date.now() - Date.parse(aliquotas.atualizadoEm)) / 86400000;
    expect(idade).toBeGreaterThanOrEqual(0);
    expect(idade).toBeLessThanOrEqual(90);
  });
  it("snapshot determinístico do cálculo 2027", () => {
    const rates = aliquotas.anos["2027"];
    expect(aliquotaEfetivaNovaPct(rates, "nenhuma", 0)).toMatchSnapshot();
    const item = { id: "ex1", ncmNbs: "", cClassTrib: "", produto: "Exemplo", precoAtualCents: 10000, custoCents: 6000,
      isPct: 0, federaisAntigosPct: 9.25, icmsIssPct: 18, reducao: "nenhuma" as const };
    expect(reprecificar(item, rates).precoNovoCents).toMatchSnapshot();
  });
  it("performance: 5000 itens reprecificados bem abaixo de 2s", () => {
    const rates = aliquotas.anos["2027"];
    const item = { id: "ex1", ncmNbs: "", cClassTrib: "", produto: "Exemplo", precoAtualCents: 10000, custoCents: 6000,
      isPct: 0, federaisAntigosPct: 9.25, icmsIssPct: 18, reducao: "nenhuma" as const };
    const t0 = performance.now();
    for (let i = 0; i < 5000; i++) reprecificar(item, rates);
    expect(performance.now() - t0).toBeLessThan(2000);
  });
});
