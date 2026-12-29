import {
  child,
  get,
  onValue,
  push,
  ref,
  serverTimestamp,
  update,
  type Unsubscribe,
} from "firebase/database"

import { doctorKey } from "@/lib/doctorName"
import { fetchDoctores } from "@/lib/doctoresRepository"
import { database } from "@/lib/firebase"
import { formatName } from "@/lib/formatName"
import { fetchHospitalLogo } from "@/lib/hospitalLogo"
import { SHARE_DAYS, type EvolucaoFormData, type EvolucaoRecord, type SharedReport } from "@/types/evolucao"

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

const sharedPath = (token: string) => `compartidos/${token}`

/** Only what the report shows: no ids, no author. */
async function sharedData(record: EvolucaoFormData): Promise<SharedReport["dados"]> {
  const { data, paciente, medicoResponsavel, plantonista, cirurgia, evolucao, conduta, observacoes, fotos } = record
  return {
    data, paciente, medicoResponsavel, plantonista, cirurgia, evolucao, conduta, observacoes,
    fotos: fotos ?? [],
    logo: record.comLogo ? await fetchHospitalLogo() : "",
  }
}

async function shareTokenOf(id: string): Promise<string | null> {
  return (await get(child(evolucoesRef(), `${id}/shareToken`))).val()
}

export async function updateEvolucao(
  id: string,
  data: EvolucaoFormData
): Promise<void> {
  const next = { ...(await linkDoctors(data)), paciente: formatName(data.paciente) }
  await update(child(evolucoesRef(), id), { ...next, updatedAt: serverTimestamp() })
  // the public copy follows corrections; its expiry stays
  const token = await shareTokenOf(id)
  if (token) await update(ref(database, sharedPath(token)), { dados: await sharedData(next) })
}

/** Takes the public copy with it. */
export async function deleteEvolucao(id: string): Promise<void> {
  const token = await shareTokenOf(id)
  await update(ref(database), {
    [`${EVOLUCOES_PATH}/${id}`]: null,
    ...(token && { [sharedPath(token)]: null }),
  })
}

/** The live link of a report, or null. */
export async function getShare(id: string): Promise<{ token: string; expiraEm: number } | null> {
  const token = await shareTokenOf(id)
  if (!token) return null
  const expiraEm: number = (await get(ref(database, `${sharedPath(token)}/expiraEm`))).val() ?? 0
  return expiraEm > Date.now() ? { token, expiraEm } : null
}

export async function createShare(id: string): Promise<{ token: string; expiraEm: number }> {
  const record = await getEvolucao(id)
  if (!record) throw new Error("Registro não encontrado.")
  const token = crypto.randomUUID()
  const expiraEm = Date.now() + SHARE_DAYS * 24 * 60 * 60 * 1000
  await update(ref(database), {
    [sharedPath(token)]: { expiraEm, dados: await sharedData(record) },
    [`${EVOLUCOES_PATH}/${id}/shareToken`]: token,
    // an expired copy is replaced, not kept
    ...(record.shareToken && { [sharedPath(record.shareToken)]: null }),
  })
  return { token, expiraEm }
}

export async function revokeShare(id: string): Promise<void> {
  const token = await shareTokenOf(id)
  if (!token) return
  await update(ref(database), {
    [sharedPath(token)]: null,
    [`${EVOLUCOES_PATH}/${id}/shareToken`]: null,
  })
}

/** Readable without login; rejects when the link is expired or revoked. */
export async function getSharedReport(token: string): Promise<SharedReport | null> {
  return (await get(ref(database, sharedPath(token)))).val()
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
