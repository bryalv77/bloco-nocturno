import { Trash2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

export interface PendingPhoto {
  file: File
  previewUrl: string
}

interface EvolucaoPhotosPreviewDialogProps {
  photos: PendingPhoto[]
  remaining: number
  onRemove: (previewUrl: string) => void
  onConfirm: () => void
  onCancel: () => void
}

export function EvolucaoPhotosPreviewDialog({
  photos,
  remaining,
  onRemove,
  onConfirm,
  onCancel,
}: EvolucaoPhotosPreviewDialogProps) {
  const excess = Math.max(photos.length - remaining, 0)
  const limitMessage =
    remaining === 0
      ? "O limite de fotos já foi atingido."
      : `Você pode adicionar mais ${remaining} ${remaining === 1 ? "foto" : "fotos"}. Remova ${excess} ${excess === 1 ? "foto" : "fotos"} para continuar.`

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onCancel()
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Confirmar fotos</DialogTitle>
          <DialogDescription>
            Revise as fotos selecionadas antes de adicionar. Use a lixeira para
            remover as que não devem ser enviadas.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[50vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((photo) => (
              <div
                key={photo.previewUrl}
                className="relative aspect-square overflow-hidden rounded-lg border border-purple-200 bg-purple-50 dark:border-purple-800 dark:bg-purple-950/30"
              >
                <img
                  src={photo.previewUrl}
                  alt={photo.file.name}
                  className="h-full w-full object-cover"
                />
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="outline"
                        onClick={() => onRemove(photo.previewUrl)}
                        className="absolute right-1.5 top-1.5 bg-background/90 text-destructive shadow-sm backdrop-blur hover:bg-background dark:bg-background/90"
                        aria-label={`Remover ${photo.file.name}`}
                      />
                    }
                  >
                    <Trash2Icon />
                  </TooltipTrigger>
                  <TooltipContent>Remover foto</TooltipContent>
                </Tooltip>
              </div>
            ))}
          </div>
        </div>

        {excess > 0 && (
          <p role="alert" className="text-xs font-medium text-destructive">
            {limitMessage}
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={onConfirm}
            disabled={photos.length === 0 || excess > 0}
          >
            Adicionar {photos.length} {photos.length === 1 ? "foto" : "fotos"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
