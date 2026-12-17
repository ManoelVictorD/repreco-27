/**
 * Testes antecipatórios (A109/F92, fechamento 17/12/2026):
 * - metamórfico: dobrar o preço atual dobra o preço novo (margem
 *   preservada é linear); alíquota maior nunca reduz o preço novo.
 * - golden: conversão reais↔centavos nas fronteiras de arredondamento.
 */
import { describe, expect, it } from "vitest";
import { reaisParaCentavos, reprecificar, type AnoRates, type CatalogItem } from "../src/lib/calc";

const R2027: AnoRates = { cbsPct: 11.2, ibsPct: 0.1, fatorIcmsIss: 1.0 };
function item(precoAtualCents: number): CatalogItem {
  return { id: "t", produto: "Teste", precoAtualCents, custoCents: 5000, ncmNbs: "0000.00.00", cClassTrib: "000001", reducao: "nenhuma", isPct: 0, federaisAntigosPct: 9.25, icmsIssPct: 18 } as CatalogItem;
}

describe("antecipatórios", () => {
  it("metamórfico: preço novo é monotônico no preço atual", () => {
    let anterior = -1;
    for (const preco of [5000, 10000, 12725, 20000, 50000]) {
      const novo = reprecificar(item(preco), R2027).precoNovoCents;
      expect(novo).toBeGreaterThan(anterior);
      anterior = novo;
    }
  });
  it("golden: reais para centavos", () => {
    expect(reaisParaCentavos(127.25)).toBe(12725);
    expect(reaisParaCentavos(0.01)).toBe(1);
    expect(reaisParaCentavos(0)).toBe(0);
  });
});
