import * as React from "react"
import { RotateCwIcon, Trash2Icon, UploadIcon } from "lucide-react"
import { toast } from "sonner"

import {
  getEntryUrl,
  type PhotoEntry,
} from "@/lib/evolucaoPhotos"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Field, FieldContent, FieldLabel } from "@/components/ui/field"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  EvolucaoPhotosPreviewDialog,
  type PendingPhoto,
} from "@/components/evolucao/EvolucaoPhotosPreviewDialog"

interface EvolucaoPhotosFieldProps {
  entries: PhotoEntry[]
  maxPhotos: number
  disabled?: boolean
  onAdd: (files: File[]) => void
  onRemove: (id: string) => void
  onRetry: (id: string) => void
}

export function EvolucaoPhotosField({
  entries,
  maxPhotos,
  disabled = false,
  onAdd,
  onRemove,
  onRetry,
}: EvolucaoPhotosFieldProps) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [pendingPhotos, setPendingPhotos] = React.useState<PendingPhoto[]>([])
  const pendingPhotosRef = React.useRef<PendingPhoto[]>([])
  pendingPhotosRef.current = pendingPhotos
  const remaining = Math.max(maxPhotos - entries.length, 0)

  React.useEffect(() => {
    const pending = pendingPhotosRef
    return () => {
      pending.current.forEach((photo) => URL.revokeObjectURL(photo.previewUrl))
    }
  }, [])

  function handleSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const fileList = event.target.files
    if (!fileList || fileList.length === 0) return
    const selected = Array.from(fileList)
    event.target.value = ""
    const files = selected.filter((file) => file.type.startsWith("image/"))
    if (files.length < selected.length) {
      toast.warning("Somente arquivos de imagem podem ser adicionados.")
    }
    if (files.length === 0) return
    pendingPhotosRef.current.forEach((photo) =>
      URL.revokeObjectURL(photo.previewUrl)
    )
    setPendingPhotos(
      files.map((file) => ({
        file,
        previewUrl: URL.createObjectURL(file),
      }))
    )
  }

  function removePendingPhoto(previewUrl: string) {
    URL.revokeObjectURL(previewUrl)
    setPendingPhotos((prev) =>
      prev.filter((photo) => photo.previewUrl !== previewUrl)
    )
  }

  function clearPendingPhotos() {
    pendingPhotosRef.current.forEach((photo) =>
      URL.revokeObjectURL(photo.previewUrl)
    )
    setPendingPhotos([])
  }

  function confirmPendingPhotos() {
    const files = pendingPhotosRef.current.map((photo) => photo.file)
    clearPendingPhotos()
    if (files.length > 0) onAdd(files)
  }

  return (
    <Field>
      <FieldLabel>Fotos do informe</FieldLabel>
      <FieldContent>
        <p className="text-xs text-muted-foreground">
          Até {maxPhotos} fotos. A seleção será revisada antes de adicionar.
        </p>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {entries.map((entry) => (
            <PhotoThumbnail
              key={entry.id}
              entry={entry}
              disabled={disabled}
              onRemove={() => onRemove(entry.id)}
              onRetry={() => onRetry(entry.id)}
            />
          ))}

          {remaining > 0 && (
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
              className={cn(
                "flex aspect-square flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed border-purple-200 bg-white/60 text-purple-700 transition-colors",
                "hover:border-purple-400 hover:bg-purple-50",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/40",
                "disabled:cursor-not-allowed disabled:opacity-50",
                "dark:border-purple-800 dark:bg-white/5 dark:text-purple-300",
                "dark:hover:border-purple-600 dark:hover:bg-purple-950/40"
              )}
            >
              <UploadIcon className="size-5" />
              <span className="text-xs font-medium">
                Adicionar foto
              </span>
              <span className="text-[10px] text-muted-foreground">
                {remaining} restante{remaining === 1 ? "" : "s"}
              </span>
            </button>
          )}
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleSelect}
          disabled={disabled || remaining === 0}
        />

        {pendingPhotos.length > 0 && (
          <EvolucaoPhotosPreviewDialog
            photos={pendingPhotos}
            remaining={remaining}
            onRemove={removePendingPhoto}
            onConfirm={confirmPendingPhotos}
            onCancel={clearPendingPhotos}
          />
        )}
      </FieldContent>
    </Field>
  )
}

interface PhotoThumbnailProps {
  entry: PhotoEntry
  disabled: boolean
  onRemove: () => void
  onRetry: () => void
}

function PhotoThumbnail({ entry, disabled, onRemove, onRetry }: PhotoThumbnailProps) {
  return (
    <div className="relative aspect-square overflow-hidden rounded-lg border border-purple-200 bg-purple-50 dark:border-purple-800 dark:bg-purple-950/30">
      <img
        src={getEntryUrl(entry)}
        alt="Foto do informe"
        className="h-full w-full object-cover"
      />

      {entry.kind === "uploading" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-purple-950/50 text-white">
          <span className="text-[10px] font-medium">
            Enviando... {Math.round(entry.progress * 100)}%
          </span>
          <div className="h-1 w-3/4 overflow-hidden rounded-full bg-white/30">
            <div
              className="h-full rounded-full bg-white transition-all"
              style={{ width: `${Math.round(entry.progress * 100)}%` }}
            />
          </div>
        </div>
      )}

      {entry.kind === "error" && (
        <button
          type="button"
          onClick={onRetry}
          disabled={disabled}
          className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-red-950/60 px-1.5 text-center text-white disabled:cursor-not-allowed"
        >
          <RotateCwIcon className="size-4" />
          <span className="text-[10px] font-medium leading-tight">
            {entry.message}
          </span>
        </button>
      )}

      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              type="button"
              size="icon-sm"
              variant="outline"
              onClick={onRemove}
              disabled={disabled}
              className="absolute right-1.5 top-1.5 bg-background/90 text-destructive shadow-sm backdrop-blur hover:bg-background dark:bg-background/90"
              aria-label="Remover foto"
            />
          }
        >
          <Trash2Icon />
        </TooltipTrigger>
        <TooltipContent>Remover foto</TooltipContent>
      </Tooltip>
    </div>
  )
}
