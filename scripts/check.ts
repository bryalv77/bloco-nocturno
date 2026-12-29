// Run with: pnpm check
import assert from "node:assert/strict"

import { doctorFullName, doctorKey, parseDoctorName } from "../src/lib/doctorName.ts"
import { EMPTY_FILTERS, filterAndSort } from "../src/lib/evolucaoFilters.ts"
import { formatName } from "../src/lib/formatName.ts"
import { pushIdTime } from "../src/lib/pushIdTime.ts"
import type { EvolucaoRecord } from "../src/types/evolucao.ts"

assert.equal(formatName("  MARIA  da SILVA "), "Maria da Silva")
assert.equal(formatName("joão d'ávila-SOUZA"), "João D'Ávila-Souza")
assert.equal(formatName("da costa"), "Da Costa")
assert.equal(formatName(""), "")

const record = (id: string, paciente: string, data: string, fotos: string[] = []) =>
  ({ id, paciente, data, fotos, medicoResponsavel: "Dra. Alba", plantonista: "",
    cirurgia: "", evolucao: "", conduta: "", observacoes: "", createdAt: 1, updatedAt: 1,
    createdBy: null }) satisfies EvolucaoRecord
const list = [record("a", "Álvaro", "2026-01-02"), record("b", "Bruna", "2026-03-04", ["x"])]
const ids = (filters = {}, key: "paciente" | "data" = "paciente", dir: "asc" | "desc" = "asc") =>
  filterAndSort(list, { ...EMPTY_FILTERS, ...filters }, { key, dir }).map((r) => r.id).join()

assert.equal(ids(), "a,b")
assert.equal(ids({}, "data", "desc"), "b,a")
assert.equal(ids({ search: "alvaro alba" }), "a")
assert.equal(ids({ search: "04/03/2026" }), "b")
assert.equal(ids({ from: "2026-02-01" }), "b")
assert.equal(ids({ to: "2026-02-01" }), "a")
assert.equal(ids({ fotos: "com" }), "b")
assert.equal(ids({ medicoResponsavel: "zzz" }), "")
const split = (input: string) => {
  const p = parseDoctorName(input)
  return [p.genero, p.nome, p.segundoNome, p.sobrenome, p.segundoSobrenome].join("|")
}
for (const [input, expected] of [
  ["Dr. Pedro Henrique Alves Pereira", "m|Pedro|Henrique|Alves|Pereira"],
  ["Dr. Jorge Luis Guerrero Cisneros", "m|Jorge|Luis|Guerrero|Cisneros"],
  ["Dra. Alba Soledad Paredes Rivera", "f|Alba|Soledad|Paredes|Rivera"],
  ["Dr. Christian Ferreira Vieira", "m|Christian||Ferreira|Vieira"],
  ["Dr. Marcos Carvalho dos Santos", "m|Marcos||Carvalho|dos Santos"],
  ["Dr. Jose de Oliveira Valle", "m|Jose||de Oliveira|Valle"],
  ["Dr. João Carlos Cisneros Guedes de Andrade", "m|João|Carlos|Cisneros|Guedes de Andrade"],
  ["Dr. Eduardo Cabral da Costa", "m|Eduardo||Cabral|da Costa"],
  ["Dra. Isabella Helena Pessanha de Lima", "f|Isabella|Helena|Pessanha|de Lima"],
  ["  dr.joão   SILVA ", "m|João||Silva|"],
  ["DRA MARIA DE FÁTIMA SOUZA", "f|Maria|de Fátima|Souza|"],
  ["Doutora Ana Paula Maria Lima", "f|Ana|Paula Maria|Lima|"],
  ["Prof. Dr. Carlos Alberto", "m|Carlos||Alberto|"],
  ["ana", "|Ana|||"],
  ["juan de la cruz", "|Juan||de la Cruz|"],
  ["Silva Santos, João Carlos", "|João|Carlos|Silva|Santos"],
  ["Dr. José Almeida Filho", "m|José||Almeida Filho|"],
  ["Dr. José Almeida, Jr.", "m|José||Almeida Jr.|"],
  ["Dr(a). Alex O'Neil-Souza", "|Alex||O'Neil-Souza|"],
  ["dr. j.p. mcdonald", "m|J.P.||Mcdonald|"],
  ["Dr Ronan McDonald", "m|Ronan||McDonald|"],
  ["Drauzio Varella", "|Drauzio||Varella|"],
  ["Dr.", "m||||"],
  ["   ", "||||"],
  ['Dr. "Beto" (Roberto) Lima 😀', "m|Beto|Roberto|Lima|"],
]) assert.equal(split(input), expected, input)

// no word is ever lost, and the printed name parses back to the same parts
for (const input of ["Dr. A B C D E F G", "da", "Dra. de los Angeles", "Ana y", "Dr. Luis de Jesus da Silva e Souza Neto"]) {
  const parts = parseDoctorName(input)
  assert.equal(doctorKey(doctorFullName(parts)), doctorKey(input), input)
  assert.deepEqual(parseDoctorName(doctorFullName(parts)), parts, input)
}
assert.equal(doctorKey("Dr. João  Silva "), doctorKey("joao silva"))
assert.notEqual(doctorKey("Dr. Ana Lima"), doctorKey("Dr. Ana Lins"))

assert.equal(new Date(pushIdTime("-OxYPOM8xzSyX_6ycLmu")).getUTCFullYear(), 2026)
assert.equal(pushIdTime("0"), 0)

console.log("check: ok")
