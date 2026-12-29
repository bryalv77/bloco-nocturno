import * as React from "react"
import { ImageIcon, Trash2Icon, UploadIcon } from "lucide-react"
import { toast } from "sonner"

import {
  removeHospitalLogo,
  saveHospitalLogo,
  subscribeHospitalLogo,
} from "@/lib/hospitalLogo"
import { BackButton } from "@/components/BackButton"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"

export function SettingsPage() {
  const [logo, setLogo] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => subscribeHospitalLogo(setLogo), [])

  async function run(action: () => Promise<void>, success: string, failure: string) {
    setBusy(true)
    try {
      await action()
      toast.success(success)
    } catch {
      toast.error(failure)
    } finally {
      setBusy(false)
    }
  }

  function handleSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    run(() => saveHospitalLogo(file), "Logo salvo.", "Não foi possível usar essa imagem.")
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-3 py-3 sm:px-5 sm:py-6">
      <div className="mb-4 flex items-center gap-2">
        <BackButton />
        <h1 className="text-base font-semibold">Ajustes</h1>
      </div>
      <Card size="sm">
        <CardContent className="flex flex-col gap-3">
          <div>
            <h2 className="font-medium">Logo do hospital</h2>
            <p className="text-muted-foreground">
              Opcional. Aparece no canto superior esquerdo do relatório em PDF.
            </p>
          </div>
          {logo === null ? (
            <Skeleton className="h-28" />
          ) : (
            <div className="flex h-28 items-center justify-center rounded-lg border border-dashed bg-white p-3">
              {logo ? (
                <img src={logo} alt="Logo do hospital" className="max-h-full max-w-full object-contain" />
              ) : (
                <ImageIcon className="size-7 text-neutral-400" />
              )}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => inputRef.current?.click()} disabled={busy || logo === null}>
              {busy ? <Spinner /> : <UploadIcon data-icon="inline-start" />}
              {logo ? "Trocar logo" : "Enviar logo"}
            </Button>
            {logo && (
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => run(removeHospitalLogo, "Logo removido.", "Não foi possível remover o logo.")}
              >
                <Trash2Icon data-icon="inline-start" />
                Remover
              </Button>
            )}
          </div>
          <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={handleSelect} />
        </CardContent>
      </Card>
    </div>
  )
}
