import * as React from "react"
import { FileDownIcon, PrinterIcon, SaveIcon, Trash2Icon } from "lucide-react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { toast } from "sonner"

import {
  deleteEvolucao,
  getEvolucao,
  updateEvolucao,
} from "@/lib/evolucaoRepository"
import {
  createUploadingPhotoEntry,
  deleteEvolucaoPhotoByUrl,
  startEvolucaoPhotoUpload,
  type PhotoEntry,
  type PhotoUploadHandle,
} from "@/lib/evolucaoPhotos"
import { formatName } from "@/lib/formatName"
import { downloadEvolucaoPdf, printEvolucaoPdf } from "@/lib/generateEvolucaoPdf"
import { savedToast } from "@/lib/savedToast"
import { validateEvolucao } from "@/lib/validateEvolucao"
import {
  MAX_EVOLUCAO_PHOTOS,
  type EvolucaoFormData,
} from "@/types/evolucao"

import { Tip } from "@/components/Tip"
import { ShareDialog } from "@/components/ShareDialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { BackButton } from "@/components/BackButton"
import { HospitalLogoButton } from "@/components/evolucao/HospitalLogoButton"
import { FormActions } from "@/components/evolucao/FormActions"
import { Card, CardContent } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { EvolucaoFormFields } from "@/components/evolucao/EvolucaoFormFields"

function generateEntryId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

export function AdminEditPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [form, setForm] = React.useState<EvolucaoFormData | null>(null)
  const [photos, setPhotos] = React.useState<PhotoEntry[]>([])
  const [initialPhotos, setInitialPhotos] = React.useState<PhotoEntry[]>([])
  const [notFound, setNotFound] = React.useState(false)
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
    if (!id) return
    getEvolucao(id).then((record) => {
      if (!record) {
        setNotFound(true)
        return
      }
      setForm({
        data: record.data,
        paciente: formatName(record.paciente),
        medicoResponsavel: record.medicoResponsavel,
        plantonista: record.plantonista,
        cirurgia: record.cirurgia,
        evolucao: record.evolucao,
        conduta: record.conduta,
        observacoes: record.observacoes,
        fotos: record.fotos ?? [],
        comLogo: record.comLogo ?? false,
      })
      const initial: PhotoEntry[] = (record.fotos ?? []).map((url) => ({
        id: generateEntryId(),
        kind: "uploaded",
        url,
      }))
      setPhotos(initial)
      setInitialPhotos(initial)
    })
  }, [id])

  React.useEffect(() => {
    const handles = uploadHandlesRef.current
    return () => {
      photosRef.current.forEach((entry) => {
        if (entry.kind !== "uploaded") URL.revokeObjectURL(entry.previewUrl)
      })
      handles.forEach((handle) => handle.cancel())
    }
  }, [])

  function uploadPhotoEntry(photoId: string, file: File) {
    if (!id) return
    const handle = startEvolucaoPhotoUpload(file, id, (fraction) => {
      setPhotos((prev) =>
        prev.map((p) =>
          p.id === photoId && p.kind === "uploading"
            ? { ...p, progress: fraction }
            : p
        )
      )
    })
    uploadHandlesRef.current.set(photoId, handle)

    handle.promise
      .then(({ url }) => {
        setPhotos((prev) =>
          prev.map((p) => {
            if (p.id !== photoId) return p
            if (p.kind !== "uploaded") URL.revokeObjectURL(p.previewUrl)
            return { id: photoId, kind: "uploaded", url }
          })
        )
      })
      .catch((error: Error) => {
        setPhotos((prev) =>
          prev.map((p) =>
            p.id === photoId && p.kind === "uploading"
              ? {
                  id: photoId,
                  kind: "error",
                  file: p.file,
                  previewUrl: p.previewUrl,
                  message: error.message,
                }
              : p
          )
        )
      })
      .finally(() => {
        uploadHandlesRef.current.delete(photoId)
      })
  }

  function updateField<K extends keyof EvolucaoFormData>(
    field: K,
    value: EvolucaoFormData[K]
  ) {
    setForm((prev) => (prev ? { ...prev, [field]: value } : prev))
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

  function retryPhoto(photoId: string) {
    setPhotos((prev) =>
      prev.map((p) => {
        if (p.id !== photoId || p.kind !== "error") return p
        uploadPhotoEntry(photoId, p.file)
        return {
          id: photoId,
          kind: "uploading",
          file: p.file,
          previewUrl: p.previewUrl,
          progress: 0,
        }
      })
    )
  }

  function removePhoto(photoId: string) {
    const entry = photosRef.current.find((p) => p.id === photoId)
    if (!entry) return
    if (entry.kind !== "uploaded") {
      uploadHandlesRef.current.get(photoId)?.cancel()
      uploadHandlesRef.current.delete(photoId)
      URL.revokeObjectURL(entry.previewUrl)
    } else {
      const isExisting = initialPhotos.some(
        (p) => p.kind === "uploaded" && p.url === entry.url
      )
      if (!isExisting) {
        deleteEvolucaoPhotoByUrl(entry.url).catch(() => undefined)
      }
    }
    setPhotos((prev) => prev.filter((p) => p.id !== photoId))
  }

  function withValidation(
    action: (data: EvolucaoFormData) => void | Promise<void>
  ): Promise<void> | void {
    if (!form) return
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
    if (!id) return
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
        const finalUrls = getPhotoUrls()

        await updateEvolucao(id, { ...data, fotos: finalUrls })

        const initialUrls = new Set(
          initialPhotos
            .filter(
              (p): p is Extract<PhotoEntry, { kind: "uploaded" }> =>
                p.kind === "uploaded"
            )
            .map((p) => p.url)
        )
        const removedUrls = [...initialUrls].filter(
          (url) => !finalUrls.includes(url)
        )
        await Promise.all(removedUrls.map(deleteEvolucaoPhotoByUrl))

        savedToast("Evolução atualizada.", { ...data, paciente: formatName(data.paciente), fotos: finalUrls })
      } catch {
        toast.error("Não foi possível salvar as alterações.")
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

  async function handleDelete() {
    if (!id) return
    try {
      const urls = initialPhotos
        .filter(
          (p): p is Extract<PhotoEntry, { kind: "uploaded" }> =>
            p.kind === "uploaded"
        )
        .map((p) => p.url)
      await deleteEvolucao(id)
      await Promise.all(
        urls.map((url) =>
          deleteEvolucaoPhotoByUrl(url).catch(() => undefined)
        )
      )
      toast.error("Registro excluído.", { icon: <Trash2Icon className="size-4" /> })
      navigate("/admin", { replace: true })
    } catch {
      toast.error("Não foi possível excluir o registro.")
    }
  }

  if (notFound) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-4 px-4 py-16 text-center">
        <p className="text-sm text-muted-foreground">
          Registro não encontrado.
        </p>
        <Tooltip>
          <TooltipTrigger render={<Button size="sm" nativeButton={false} render={<Link to="/admin" />} />}>
            Voltar para a lista
          </TooltipTrigger>
          <TooltipContent>Voltar para os registros</TooltipContent>
        </Tooltip>
      </div>
    )
  }

  if (!form) {
    return (
      <div className="flex flex-1 items-center justify-center py-24">
        <Spinner className="size-6 text-primary" />
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-3 py-3 sm:px-5 sm:py-6">
      <div className="mb-3 flex items-center gap-2">
        <BackButton />
        <h1 className="flex-1 text-base font-semibold">Editar evolução</h1>
        {id && <ShareDialog id={id} />}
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
        <AlertDialog>
          <Tip label="Excluir evolução">
            <AlertDialogTrigger
              render={<Button variant="destructive" size="lg" className="sm:mr-auto" aria-label="Excluir" />}
            >
              <Trash2Icon />
              <span className="hidden sm:inline">Excluir</span>
            </AlertDialogTrigger>
          </Tip>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir evolução?</AlertDialogTitle>
              <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <Tip label="Fechar sem excluir">
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
              </Tip>
              <Tip label="Confirmar exclusão">
                <AlertDialogAction variant="destructive" onClick={handleDelete}>Excluir</AlertDialogAction>
              </Tip>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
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
