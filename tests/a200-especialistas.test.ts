import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { validarItem, type CatalogItem } from '../src/lib/calc';

// MC/DC: preco aceito exige inteiro E nao negativo E dentro do
// teto. Cada violacao sozinha reprova o item do catalogo.
const item = (precoAtualCents: number): CatalogItem => ({
  produto: 'Item MC/DC', precoAtualCents, custoCents: 500,
  isPct: 0, federaisAntigosPct: 10, icmsIssPct: 5, reducao: 'nenhuma',
} as CatalogItem);
describe('A200 MC/DC e codificacao segura', () => {
  it('cada condicao do preco decide de forma independente', () => {
    expect(() => validarItem(item(1000))).not.toThrow();
    expect(() => validarItem(item(1000.5))).toThrow();
    expect(() => validarItem(item(-1))).toThrow();
    expect(() => validarItem(item(1_000_000_000_000))).toThrow();
  });
  it('padrao de codificacao e conferencias presentes', () => {
    expect(readFileSync('docs/CODIFICACAO-SEGURA.md', 'utf8')).toContain('PW.5.1');
    expect(readFileSync('docs/SLO.md', 'utf8')).toContain('Caixa-preta');
  });
});
