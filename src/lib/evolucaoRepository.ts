import {
  child,
  get,
  onValue,
  push,
  ref,
  remove,
  serverTimestamp,
  update,
  type Unsubscribe,
} from "firebase/database"

import { doctorKey } from "@/lib/doctorName"
import { fetchDoctores } from "@/lib/doctoresRepository"
import { database } from "@/lib/firebase"
import { formatName } from "@/lib/formatName"
import type { EvolucaoFormData, EvolucaoRecord } from "@/types/evolucao"

const EVOLUCOES_PATH = "evolucoes"

function evolucoesRef() {
  return ref(database, EVOLUCOES_PATH)
}

/** Links the typed names to listed doctors, and uses their listed spelling. */
async function linkDoctors(data: EvolucaoFormData): Promise<EvolucaoFormData> {
  const doctors = await fetchDoctores()
  const find = (name: string) => doctors.find((d) => doctorKey(d.name) === doctorKey(name))
  const medico = find(data.medicoResponsavel)
  const plantonista = find(data.plantonista)
  return {
    ...data,
    medicoResponsavel: medico?.name ?? data.medicoResponsavel.trim(),
    medicoResponsavelId: medico?.key ?? null,
    plantonista: plantonista?.name ?? data.plantonista.trim(),
    plantonistaId: plantonista?.key ?? null,
  }
}

export async function createEvolucao(
  data: EvolucaoFormData,
  createdBy: string | null,
  id = push(evolucoesRef()).key as string
): Promise<string> {
  await update(child(evolucoesRef(), id), {
    ...(await linkDoctors(data)),
    paciente: formatName(data.paciente),
    createdBy,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  })
  return id
}

export async function updateEvolucao(
  id: string,
  data: EvolucaoFormData
): Promise<void> {
  await update(child(evolucoesRef(), id), {
    ...(await linkDoctors(data)),
    paciente: formatName(data.paciente),
    updatedAt: serverTimestamp(),
  })
}

export async function deleteEvolucao(id: string): Promise<void> {
  await remove(child(evolucoesRef(), id))
}

export async function getEvolucao(id: string): Promise<EvolucaoRecord | null> {
  const snapshot = await get(child(evolucoesRef(), id))
  if (!snapshot.exists()) return null
  return { id, ...(snapshot.val() as Omit<EvolucaoRecord, "id">) }
}

export function subscribeEvolucoes(
  onChange: (records: EvolucaoRecord[]) => void
): Unsubscribe {
  return onValue(evolucoesRef(), (snapshot) => {
    const value = snapshot.val() as Record<
      string,
      Omit<EvolucaoRecord, "id">
    > | null

    const records = value
      ? Object.entries(value).map(([id, record]) => ({ id, ...record }))
      : []

    records.sort((a, b) => b.createdAt - a.createdAt)
    onChange(records)
  })
}
