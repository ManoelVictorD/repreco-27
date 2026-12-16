// check-frescor.mjs — elevação onda 2: alíquotas versionadas vencem.
// atualizadoEm de src/data/aliquotas.json >90 dias falha: a CBS de
// referência dependia do Senado até 15/12/2026 — revisar na fonte.
import { readFileSync } from "node:fs";
const d = JSON.parse(readFileSync(new URL("../src/data/aliquotas.json", import.meta.url), "utf8"));
const idade = (Date.now() - Date.parse(d.atualizadoEm)) / 86400000;
console.log(`aliquotas atualizadoEm=${d.atualizadoEm} idade=${idade.toFixed(0)}d (limite 90d)`);
if (!(idade >= 0 && idade <= 90)) { console.error("FRESCOR VENCIDO: revisar alíquotas na fonte oficial."); process.exit(1); }
console.log("OK: dentro da validade de revisão.");
