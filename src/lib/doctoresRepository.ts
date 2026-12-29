import { get, onValue, push, ref, update, type Unsubscribe } from "firebase/database"
import { getDownloadURL, ref as storageRef, uploadBytes } from "firebase/storage"

import { compressImage } from "@/lib/compressImage"
import { doctorFullName, doctorKey, parseDoctorName, type DoctorNameParts } from "@/lib/doctorName"
import { deleteEvolucaoPhotoByUrl } from "@/lib/evolucaoPhotos"
import { database, storage } from "@/lib/firebase"
import { pushIdTime } from "@/lib/pushIdTime"

const DOCTORES_PATH = "doctores"
// Kept apart from DOCTORES_PATH so doctor lists never download the notes.
const NOTAS_PATH = "doctoresNotas"

/** What is stored under doctores/{key}. */
export interface DoctorData extends DoctorNameParts {
  hospital: string
  foto: string
}

export interface DoctorEntry extends DoctorData {
  key: string
  /** Full name, as printed on reports. */
  name: string
  createdAt: number
  updatedAt: number
}

export function doctorData(input: Partial<DoctorData>): DoctorData {
  const text = (value?: string) => (value ?? "").trim().replace(/\s+/g, " ")
  return {
    genero: input.genero ?? "",
    nome: text(input.nome),
    segundoNome: text(input.segundoNome),
    sobrenome: text(input.sobrenome),
    segundoSobrenome: text(input.segundoSobrenome),
    hospital: text(input.hospital),
    foto: input.foto ?? "",
  }
}

function toEntry(key: string, value: unknown): DoctorEntry | null {
  if (!value) return null
  // old entries were a plain string
  const stored = (typeof value === "string" ? parseDoctorName(value) : value) as Partial<DoctorEntry>
  const data = doctorData(stored)
  const name = doctorFullName(data)
  if (!data.nome) return null
  const createdAt = stored.createdAt ?? pushIdTime(key)
  return { ...data, key, name, createdAt, updatedAt: stored.updatedAt ?? createdAt }
}

// Object.entries also covers the array RTDB returns for numeric keys
function normalizeDoctors(value: unknown): DoctorEntry[] {
  return Object.entries((value ?? {}) as Record<string, unknown>)
    .map(([key, stored]) => toEntry(key, stored))
    .filter((entry): entry is DoctorEntry => entry !== null)
}

export function subscribeDoctores(
  onChange: (doctors: DoctorEntry[]) => void
): Unsubscribe {
  return onValue(ref(database, DOCTORES_PATH), (snapshot) => {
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
  const snapshot = await get(ref(database, DOCTORES_PATH))
  return normalizeDoctors(snapshot.val())
}

async function uploadDoctorPhoto(key: string, file: File): Promise<string> {
  const { blob } = await compressImage(file)
  const fileRef = storageRef(storage, `medicos/${key}/${Date.now()}.jpg`)
  await uploadBytes(fileRef, blob, { contentType: "image/jpeg" })
  return getDownloadURL(fileRef)
}

function assertAvailable(doctors: DoctorEntry[], data: DoctorData, ownKey?: string) {
  if (!data.nome) {
    throw new Error("Informe o nome do médico.")
  }
  const name = doctorFullName(data)
  const taken = doctors.find((d) => d.key !== ownKey && doctorKey(d.name) === doctorKey(name))
  if (taken) {
    throw new Error(`Já existe: ${taken.name}.`)
  }
}

/** The new name (and link) for every report that points at this doctor. */
async function recordUpdates(key: string, previousName: string, name: string) {
  const snapshot = await get(ref(database, "evolucoes"))
  const updates: Record<string, string> = {}
  snapshot.forEach((child) => {
    for (const field of ["medicoResponsavel", "plantonista"]) {
      const record = child.val()
      const linked = record[`${field}Id`]
      if (linked === key || (!linked && doctorKey(record[field] ?? "") === doctorKey(previousName))) {
        updates[`evolucoes/${child.key}/${field}`] = name
        updates[`evolucoes/${child.key}/${field}Id`] = key
        if (record.shareToken) updates[`compartidos/${record.shareToken}/dados/${field}`] = name
      }
    }
  })
  return updates
}

export async function addDoctor(
  input: Partial<DoctorData>,
  notes = "",
  photo?: File
): Promise<DoctorEntry> {
  const data = doctorData(input)
  assertAvailable(await fetchDoctores(), data)
  const key = push(ref(database, DOCTORES_PATH)).key
  if (!key) {
    throw new Error("Falha ao gerar identificador do médico.")
  }
  if (photo) data.foto = await uploadDoctorPhoto(key, photo)
  const now = Date.now()
  const stored = { ...data, createdAt: now, updatedAt: now }
  await update(ref(database), {
    [`${DOCTORES_PATH}/${key}`]: stored,
    [`${NOTAS_PATH}/${key}`]: notes.trim() || null,
  })
  return { ...stored, key, name: doctorFullName(data) }
}

export async function updateDoctor(
  key: string,
  input: Partial<DoctorData>,
  notes: string,
  photo?: File
): Promise<void> {
  const data = doctorData(input)
  const doctors = await fetchDoctores()
  assertAvailable(doctors, data, key)
  const previous = doctors.find((d) => d.key === key)
  if (!previous) {
    throw new Error("Este médico não existe mais.")
  }
  if (photo) data.foto = await uploadDoctorPhoto(key, photo)
  const name = doctorFullName(data)
  await update(ref(database), {
    ...(name !== previous.name && (await recordUpdates(key, previous.name, name))),
    [`${DOCTORES_PATH}/${key}`]: { ...data, createdAt: previous.createdAt, updatedAt: Date.now() },
    [`${NOTAS_PATH}/${key}`]: notes.trim() || null,
  })
  if (previous.foto && previous.foto !== data.foto) {
    await deleteEvolucaoPhotoByUrl(previous.foto).catch(() => undefined)
  }
}

/** Reports keep the doctor's name as text, so deleting never blanks them. */
export async function deleteDoctor(doctor: DoctorEntry): Promise<void> {
  await update(ref(database), {
    [`${DOCTORES_PATH}/${doctor.key}`]: null,
    [`${NOTAS_PATH}/${doctor.key}`]: null,
  })
  if (doctor.foto) {
    await deleteEvolucaoPhotoByUrl(doctor.foto).catch(() => undefined)
  }
}
