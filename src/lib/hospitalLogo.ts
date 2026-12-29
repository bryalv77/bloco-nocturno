import { get, onValue, ref, set, type Unsubscribe } from "firebase/database"

import { database } from "@/lib/firebase"

// Stored as a small data URL so the PDF can embed it without Storage or CORS.
const logoRef = () => ref(database, "config/hospitalLogo")
const MAX_SIDE = 400

export function subscribeHospitalLogo(onChange: (logo: string) => void): Unsubscribe {
  return onValue(logoRef(), (snapshot) => onChange(snapshot.val() ?? ""))
}

export async function fetchHospitalLogo(): Promise<string> {
  return (await get(logoRef())).val() ?? ""
}

export async function saveHospitalLogo(file: File): Promise<void> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  await set(logoRef(), canvas.toDataURL("image/png"))
}

export async function removeHospitalLogo(): Promise<void> {
  await set(logoRef(), null)
}
