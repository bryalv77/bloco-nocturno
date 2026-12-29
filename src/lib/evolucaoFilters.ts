import type { EvolucaoRecord } from "@/types/evolucao"

export const SORT_OPTIONS = {
  data: "Data",
  paciente: "Paciente",
  medicoResponsavel: "Médico responsável",
  plantonista: "Plantonista",
  cirurgia: "Cirurgia",
  fotos: "Fotos",
  createdAt: "Criado em",
  updatedAt: "Atualizado em",
} as const

export type SortKey = keyof typeof SORT_OPTIONS
export interface Sort {
  key: SortKey
  dir: "asc" | "desc"
}

export const EMPTY_FILTERS = {
  search: "",
  from: "",
  to: "",
  paciente: "",
  medicoResponsavel: "",
  plantonista: "",
  cirurgia: "",
  fotos: "",
}

export type Filters = typeof EMPTY_FILTERS

export function fold(text: string | undefined): string {
  return (text ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim()
}

export function filterAndSort(
  records: EvolucaoRecord[],
  filters: Filters,
  sort: Sort
): EvolucaoRecord[] {
  const terms = fold(filters.search).split(/\s+/).filter(Boolean)
  const textFilters = ["paciente", "medicoResponsavel", "plantonista", "cirurgia"] as const

  const result = records.filter((r) => {
    if (filters.from && r.data < filters.from) return false
    if (filters.to && r.data > filters.to) return false
    if (textFilters.some((k) => !fold(r[k]).includes(fold(filters[k])))) return false
    const photoCount = r.fotos?.length ?? 0
    if (filters.fotos === "com" && photoCount === 0) return false
    if (filters.fotos === "sem" && photoCount > 0) return false
    const haystack = fold(
      [r.paciente, r.medicoResponsavel, r.plantonista, r.cirurgia, r.evolucao,
        r.conduta, r.observacoes, r.data?.split("-").reverse().join("/")].join(" ")
    )
    return terms.every((term) => haystack.includes(term))
  })

  const value = (r: EvolucaoRecord): string | number => {
    if (sort.key === "fotos") return r.fotos?.length ?? 0
    if (sort.key === "createdAt" || sort.key === "updatedAt") return r[sort.key] ?? 0
    return fold(r[sort.key])
  }
  const factor = sort.dir === "asc" ? 1 : -1

  return result.sort((a, b) => {
    const x = value(a)
    const y = value(b)
    const compared =
      typeof x === "number" ? x - (y as number) : x.localeCompare(y as string, "pt-BR")
    return compared * factor || (b.createdAt ?? 0) - (a.createdAt ?? 0)
  })
}
