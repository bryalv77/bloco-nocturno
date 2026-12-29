import * as React from "react"
import { CheckIcon, ImageIcon, Trash2Icon, UploadIcon } from "lucide-react"
import { toast } from "sonner"

import {
  removeHospitalLogo,
  saveHospitalLogo,
  subscribeHospitalLogo,
} from "@/lib/hospitalLogo"
import { Tip } from "@/components/Tip"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Spinner } from "@/components/ui/spinner"

interface HospitalLogoButtonProps {
  enabled: boolean
  onChange: (enabled: boolean) => void
}

export function HospitalLogoButton({ enabled, onChange }: HospitalLogoButtonProps) {
  const [logo, setLogo] = React.useState("")
  const [busy, setBusy] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => subscribeHospitalLogo(setLogo), [])

  async function run(action: () => Promise<void>, failure: string) {
    setBusy(true)
    try {
      await action()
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
    run(async () => {
      await saveHospitalLogo(file)
      onChange(true)
    }, "Não foi possível usar essa imagem.")
  }

  const active = enabled && !!logo

  return (
    <>
      <Popover>
        <Tip label="Logo do hospital no relatório">
          <PopoverTrigger
            render={<Button type="button" variant={active ? "secondary" : "outline"} size="sm" />}
          >
            {active ? <CheckIcon data-icon="inline-start" /> : <ImageIcon data-icon="inline-start" />}
            Logo
          </PopoverTrigger>
        </Tip>
        <PopoverContent align="end" className="flex w-64 flex-col gap-2">
          {logo ? (
            <>
              <div className="flex h-20 items-center justify-center rounded-md bg-white p-2">
                <img src={logo} alt="Logo do hospital" className="max-h-full max-w-full object-contain" />
              </div>
              <Tip label={enabled ? "Não imprimir o logo" : "Imprimir o logo"}>
                <Button type="button" onClick={() => onChange(!enabled)}>
                  {enabled ? "Tirar deste relatório" : "Usar neste relatório"}
                </Button>
              </Tip>
              <div className="flex gap-2">
                <Tip label="Enviar outra imagem">
                  <Button type="button" variant="outline" className="flex-1" disabled={busy} onClick={() => inputRef.current?.click()}>
                    {busy ? <Spinner /> : <UploadIcon data-icon="inline-start" />}
                    Trocar
                  </Button>
                </Tip>
                <Tip label="Apagar logo salvo">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={busy}
                    aria-label="Apagar logo salvo"
                   
                    onClick={() => run(removeHospitalLogo, "Não foi possível apagar o logo.")}
                  >
                    <Trash2Icon />
                  </Button>
                </Tip>
              </div>
            </>
          ) : (
            <Tip label="Escolher uma imagem">
              <Button type="button" disabled={busy} onClick={() => inputRef.current?.click()}>
                {busy ? <Spinner /> : <UploadIcon data-icon="inline-start" />}
                Enviar logo do hospital
              </Button>
            </Tip>
          )}
        </PopoverContent>
      </Popover>
      {/* outside the popover, which unmounts while the file picker is open */}
      <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={handleSelect} />
    </>
  )
}
