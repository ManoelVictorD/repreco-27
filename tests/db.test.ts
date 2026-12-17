/**
 * Persistência local (fechamento 17/12/2026): roundtrip real no
 * IndexedDB (fake-indexeddb) — salvar/carregar itens saneados e
 * alíquotas editadas, incluindo dado corrompido virando null/vazio.
 */
import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import type { CatalogItem } from "../src/lib/calc";
import {
  carregarAliquotasEditadas,
  carregarItens,
  db,
  limparAliquotasEditadas,
  salvarAliquotasEditadas,
  salvarItens,
} from "../src/lib/db";
import { aliquotasPadrao } from "../src/lib/rates";

const item: CatalogItem = {
  id: "t1", produto: "Produto teste", precoAtualCents: 12725, custoCents: 5000,
  ncmNbs: "0000.00.00", cClassTrib: "000001", reducao: "nenhuma", isPct: 0,
  federaisAntigosPct: 9.25, icmsIssPct: 18,
};

describe("db (IndexedDB)", () => {
  beforeEach(async () => {
    await db.itens.clear();
    await db.meta.clear();
  });

  it("roundtrip de itens com saneamento", async () => {
    await salvarItens([item, { ...item, id: "ruim", precoAtualCents: -1 } as CatalogItem]);
    const lidos = await carregarItens();
    expect(lidos.map((i) => i.id)).toEqual(["t1"]);
    await salvarItens([]);
    expect(await carregarItens()).toEqual([]);
  });

  it("roundtrip de alíquotas editadas e limpeza", async () => {
    expect(await carregarAliquotasEditadas()).toBeNull();
    await salvarAliquotasEditadas(aliquotasPadrao());
    expect(await carregarAliquotasEditadas()).toEqual(aliquotasPadrao());
    await limparAliquotasEditadas();
    expect(await carregarAliquotasEditadas()).toBeNull();
  });

  it("alíquota corrompida no banco vira null, nunca quebra", async () => {
    await db.meta.put({ chave: "aliquotas", valor: "{não é json" });
    expect(await carregarAliquotasEditadas()).toBeNull();
  });
});
