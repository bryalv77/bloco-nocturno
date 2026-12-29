import * as React from "react"
import { FileDownIcon, PrinterIcon, SaveIcon } from "lucide-react"
import { push, ref } from "firebase/database"
import { useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { useAuth } from "@/contexts/AuthContext"
import { createEvolucao } from "@/lib/evolucaoRepository"
import { database } from "@/lib/firebase"
import { formatName } from "@/lib/formatName"
import { savedToast } from "@/lib/savedToast"
import {
  createUploadingPhotoEntry,
  deleteEvolucaoPhotoByUrl,
  startEvolucaoPhotoUpload,
  type PhotoEntry,
  type PhotoUploadHandle,
} from "@/lib/evolucaoPhotos"
import { downloadEvolucaoPdf, printEvolucaoPdf } from "@/lib/generateEvolucaoPdf"
import { validateEvolucao } from "@/lib/validateEvolucao"
import {
  EMPTY_EVOLUCAO_FORM,
  MAX_EVOLUCAO_PHOTOS,
  type EvolucaoFormData,
} from "@/types/evolucao"

import { Tip } from "@/components/Tip"
import { EvolucaoFormFields } from "@/components/evolucao/EvolucaoFormFields"
import { HospitalLogoButton } from "@/components/evolucao/HospitalLogoButton"
import { FormActions } from "@/components/evolucao/FormActions"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"

function getTodayIsoDate(): string {
  const today = new Date()
  const yyyy = today.getFullYear()
  const mm = String(today.getMonth() + 1).padStart(2, "0")
  const dd = String(today.getDate()).padStart(2, "0")
  return `${yyyy}-${mm}-${dd}`
}

export function EvolucaoFormPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [evolucaoId] = React.useState(
    () => push(ref(database, "evolucoes")).key as string
  )
  const [form, setForm] = React.useState<EvolucaoFormData>(() => ({
    ...EMPTY_EVOLUCAO_FORM,
    data: getTodayIsoDate(),
  }))
  const [photos, setPhotos] = React.useState<PhotoEntry[]>([])
  const [errors, setErrors] = React.useState<
    Partial<Record<keyof EvolucaoFormData, string>>
  >({})
  const [isSaving, setIsSaving] = React.useState(false)
  const [isPrinting, setIsPrinting] = React.useState(false)
  const [isDownloading, setIsDownloading] = React.useState(false)

  const photosRef = React.useRef<PhotoEntry[]>([])
  photosRef.current = photos
  const uploadHandlesRef = React.useRef(new Map<string, PhotoUploadHandle>())

  React.useEffect(() => {
    const handles = uploadHandlesRef.current
    return () => {
      photosRef.current.forEach((entry) => {
        if (entry.kind !== "uploaded") URL.revokeObjectURL(entry.previewUrl)
      })
      handles.forEach((handle) => handle.cancel())
    }
  }, [])

  function uploadPhotoEntry(id: string, file: File) {
    const handle = startEvolucaoPhotoUpload(file, evolucaoId, (fraction) => {
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === id && p.kind === "uploading" ? { ...p, progress: fraction } : p
        )
      )
    })
    uploadHandlesRef.current.set(id, handle)

    handle.promise
      .then(({ url }) => {
        setPhotos((prev) =>
          prev.map((p) => {
            if (p.id !== id) return p
            if (p.kind !== "uploaded") URL.revokeObjectURL(p.previewUrl)
            return { id, kind: "uploaded", url }
          })
        )
      })
      .catch((error: Error) => {
        setPhotos((prev) =>
          prev.map((p) =>
            p.id === id && p.kind === "uploading"
              ? { id, kind: "error", file: p.file, previewUrl: p.previewUrl, message: error.message }
              : p
          )
        )
      })
      .finally(() => {
        uploadHandlesRef.current.delete(id)
      })
  }

  function updateField<K extends keyof EvolucaoFormData>(
    field: K,
    value: EvolucaoFormData[K]
  ) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  function addPhotos(files: File[]) {
    setPhotos((prev) => {
      const remaining = MAX_EVOLUCAO_PHOTOS - prev.length
      if (remaining <= 0) return prev
      const accepted = files.slice(0, remaining)
      const entries = accepted.map(createUploadingPhotoEntry)
      entries.forEach((entry) => {
        if (entry.kind === "uploading") uploadPhotoEntry(entry.id, entry.file)
      })
      return [...prev, ...entries]
    })
  }

  function retryPhoto(id: string) {
    setPhotos((prev) =>
      prev.map((p) => {
        if (p.id !== id || p.kind !== "error") return p
        uploadPhotoEntry(id, p.file)
        return { id, kind: "uploading", file: p.file, previewUrl: p.previewUrl, progress: 0 }
      })
    )
  }

  function removePhoto(id: string) {
    const entry = photosRef.current.find((p) => p.id === id)
    if (!entry) return
    if (entry.kind !== "uploaded") {
      uploadHandlesRef.current.get(id)?.cancel()
      uploadHandlesRef.current.delete(id)
      URL.revokeObjectURL(entry.previewUrl)
    } else {
      deleteEvolucaoPhotoByUrl(entry.url).catch(() => undefined)
    }
    setPhotos((prev) => prev.filter((p) => p.id !== id))
  }

  function withValidation(
    action: (data: EvolucaoFormData) => void | Promise<void>
  ): Promise<void> | void {
    const nextErrors = validateEvolucao(form)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      toast.error("Preencha os campos obrigatórios antes de continuar.")
      return
    }
    return action(form)
  }

  function getPhotoUrls(): string[] {
    return photos
      .filter(
        (p): p is Extract<PhotoEntry, { kind: "uploaded" }> =>
          p.kind === "uploaded"
      )
      .map((p) => p.url)
  }

  function photosStillUploading(): boolean {
    return photos.some((p) => p.kind === "uploading")
  }

  function photosHaveError(): boolean {
    return photos.some((p) => p.kind === "error")
  }

  async function handleSave() {
    await withValidation(async (data) => {
      if (photosStillUploading()) {
        toast.error("Aguarde o envio das fotos para salvar.")
        return
      }
      if (photosHaveError()) {
        toast.error("Remova ou tente novamente as fotos com erro antes de salvar.")
        return
      }
      setIsSaving(true)
      try {
        await createEvolucao(
          { ...data, fotos: getPhotoUrls() },
          user?.uid ?? null,
          evolucaoId
        )
        savedToast("Evolução salva.", { ...data, paciente: formatName(data.paciente), fotos: getPhotoUrls() })
        navigate("/admin")
      } catch {
        toast.error("Não foi possível salvar a evolução. Tente novamente.")
      } finally {
        setIsSaving(false)
      }
    })
  }

  async function handleDownload() {
    await withValidation(async (data) => {
      setIsDownloading(true)
      try {
        await downloadEvolucaoPdf({ ...data, fotos: getPhotoUrls() })
      } catch {
        toast.error("Não foi possível gerar o PDF. Tente novamente.")
      } finally {
        setIsDownloading(false)
      }
    })
  }

  async function handlePrint() {
    await withValidation(async (data) => {
      setIsPrinting(true)
      try {
        await printEvolucaoPdf({ ...data, fotos: getPhotoUrls() })
      } catch {
        toast.error("Não foi possível abrir a impressão. Tente novamente.")
      } finally {
        setIsPrinting(false)
      }
    })
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-3 py-3 sm:px-5 sm:py-6">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h1 className="text-base font-semibold">Nova evolução</h1>
        <HospitalLogoButton enabled={!!form.comLogo} onChange={(value) => updateField("comLogo", value)} />
      </div>
      <Card size="sm" className="max-sm:bg-transparent max-sm:py-0 max-sm:shadow-none max-sm:ring-0">
        <CardContent className="max-sm:px-0">
          <EvolucaoFormFields
            form={form}
            errors={errors}
            onChange={updateField}
            photos={photos}
            onAddPhotos={addPhotos}
            onRemovePhoto={removePhoto}
            onRetryPhoto={retryPhoto}
            photosDisabled={isSaving}
          />
        </CardContent>
      </Card>

      <FormActions>
        <Tip label="Imprimir">
          <Button variant="outline" size="lg" onClick={handlePrint} disabled={isPrinting} aria-label="Imprimir">
            {isPrinting ? <Spinner /> : <PrinterIcon />}
            <span className="hidden sm:inline">Imprimir</span>
          </Button>
        </Tip>
        <Tip label="Baixar PDF">
          <Button variant="outline" size="lg" onClick={handleDownload} disabled={isDownloading} aria-label="Baixar PDF">
            {isDownloading ? <Spinner /> : <FileDownIcon />}
            <span className="hidden sm:inline">Baixar PDF</span>
          </Button>
        </Tip>
        <Tip label="Salvar">
          <Button size="lg" className="flex-1 sm:flex-none" onClick={handleSave} disabled={isSaving}>
            {isSaving ? <Spinner /> : <SaveIcon data-icon="inline-start" />}
            {isSaving ? "Salvando..." : "Salvar"}
          </Button>
        </Tip>
      </FormActions>
    </div>
  )
}
