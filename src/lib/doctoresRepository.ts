import {
  get,
  onValue,
  push,
  ref,
  update,
  type Unsubscribe,
} from "firebase/database"

import { doctorKey, normalizeDoctorName } from "@/lib/doctorName"
import { database } from "@/lib/firebase"

const DOCTORES_PATH = "doctores"
// Kept apart from DOCTORES_PATH so the public form never downloads the notes.
const NOTAS_PATH = "doctoresNotas"

function doctoresRef() {
  return ref(database, DOCTORES_PATH)
}

export interface DoctorEntry {
  key: string
  name: string
}

function normalizeDoctors(value: unknown): DoctorEntry[] {
  if (!value) return []

  if (Array.isArray(value)) {
    return value
      .map((name, index) => {
        if (typeof name !== "string") return null
        const trimmed = name.trim()
        if (!trimmed) return null
        return { key: String(index), name: trimmed }
      })
      .filter((entry): entry is DoctorEntry => entry !== null)
  }

  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, name]) => {
        if (typeof name !== "string") return null
        const trimmed = name.trim()
        if (!trimmed) return null
        return { key, name: trimmed }
      })
      .filter((entry): entry is DoctorEntry => entry !== null)
  }

  return []
}

export function subscribeDoctores(
  onChange: (doctors: DoctorEntry[]) => void
): Unsubscribe {
  return onValue(doctoresRef(), (snapshot) => {
    onChange(normalizeDoctors(snapshot.val()))
  })
}

export function subscribeDoctorNotes(
  onChange: (notes: Record<string, string>) => void
): Unsubscribe {
  return onValue(ref(database, NOTAS_PATH), (snapshot) => {
    const notes: Record<string, string> = {}
    // forEach, because RTDB turns numeric keys into arrays in val()
    snapshot.forEach((child) => {
      notes[child.key] = String(child.val())
    })
    onChange(notes)
  })
}

export async function fetchDoctores(): Promise<DoctorEntry[]> {
  const snapshot = await get(doctoresRef())
  return normalizeDoctors(snapshot.val())
}

/** Returns the name to store, or throws if it lacks a title or is taken. */
async function checkDoctorName(name: string, ownKey?: string): Promise<string> {
  const normalized = normalizeDoctorName(name)
  if (!normalized) {
    throw new Error('Comece com "Dr." ou "Dra." seguido do nome.')
  }
  const taken = (await fetchDoctores()).find(
    (d) => d.key !== ownKey && doctorKey(d.name) === doctorKey(normalized)
  )
  if (taken) {
    throw new Error(`Já existe: ${taken.name}.`)
  }
  return normalized
}

function saveDoctor(key: string, name: string, notes: string) {
  return update(ref(database), {
    [`${DOCTORES_PATH}/${key}`]: name,
    [`${NOTAS_PATH}/${key}`]: notes.trim() || null,
  })
}

export async function addDoctor(name: string, notes = ""): Promise<DoctorEntry> {
  const checked = await checkDoctorName(name)
  const newRef = push(doctoresRef())
  if (!newRef.key) {
    throw new Error("Falha ao gerar identificador do médico.")
  }
  await saveDoctor(newRef.key, checked, notes)
  return { key: newRef.key, name: checked }
}

export async function updateDoctor(
  key: string,
  name: string,
  notes: string
): Promise<void> {
  await saveDoctor(key, await checkDoctorName(name, key), notes)
}

export async function deleteDoctor(key: string): Promise<void> {
  await update(ref(database), {
    [`${DOCTORES_PATH}/${key}`]: null,
    [`${NOTAS_PATH}/${key}`]: null,
  })
}
