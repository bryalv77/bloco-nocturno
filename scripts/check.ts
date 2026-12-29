// Run with: pnpm check
import assert from "node:assert/strict"

import { doctorKey, normalizeDoctorName } from "../src/lib/doctorName.ts"
import { EMPTY_FILTERS, filterAndSort } from "../src/lib/evolucaoFilters.ts"
import { formatName } from "../src/lib/formatName.ts"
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
assert.equal(normalizeDoctorName(" dr  Juan Perez "), "Dr. Juan Perez")
assert.equal(normalizeDoctorName("DRA.Alba"), "Dra. Alba")
assert.equal(normalizeDoctorName("Drauzio Varella"), null)
assert.equal(normalizeDoctorName("Dr."), null)
assert.equal(doctorKey("Dr. João  Silva "), doctorKey("joao silva"))
assert.notEqual(doctorKey("Dr. Ana Lima"), doctorKey("Dr. Ana Lins"))

console.log("check: ok")
