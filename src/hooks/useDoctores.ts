import * as React from "react"

import {
  subscribeDoctores,
  subscribeDoctorNotes,
  type DoctorEntry,
} from "@/lib/doctoresRepository"

export function useDoctores(): DoctorEntry[] {
  const [doctors, setDoctors] = React.useState<DoctorEntry[]>([])

  React.useEffect(() => {
    return subscribeDoctores(setDoctors)
  }, [])

  return doctors
}

// null while loading, so an edit can't overwrite notes it hasn't read yet
export function useDoctorNotes(): Record<string, string> | null {
  const [notes, setNotes] = React.useState<Record<string, string> | null>(null)

  React.useEffect(() => {
    return subscribeDoctorNotes(setNotes)
  }, [])

  return notes
}
