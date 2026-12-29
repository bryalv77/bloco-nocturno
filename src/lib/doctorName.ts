import { fold } from "./evolucaoFilters.ts"

const PREFIX = /^\s*(dra|dr)(?![\p{L}])\.?\s*/iu

/** Identity of a doctor: ignores title, accents, case and extra spaces. */
export function doctorKey(name: string): string {
  return fold(name.replace(PREFIX, "")).replace(/\s+/g, " ")
}

/** "dr  Juan Perez " -> "Dr. Juan Perez". Null when the title or the name is missing. */
export function normalizeDoctorName(name: string): string | null {
  const title = PREFIX.exec(name)?.[1]
  const rest = name.replace(PREFIX, "").trim().replace(/\s+/g, " ")
  if (!title || !rest) return null
  return `${title.toLowerCase() === "dra" ? "Dra." : "Dr."} ${rest}`
}
