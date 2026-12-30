import * as React from "react"
import { CopyIcon, Share2Icon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { createShare, getShare, revokeShare } from "@/lib/evolucaoRepository"
import { SHARE_DAYS } from "@/types/evolucao"

import { Tip } from "@/components/Tip"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"

type Share = Awaited<ReturnType<typeof getShare>>

/** "row": the small solid button of a table row. */
export function ShareDialog({ id, row }: { id: string; row?: boolean }) {
  const [open, setOpen] = React.useState(false)
  // undefined while loading
  const [share, setShare] = React.useState<Share>()
  const [isBusy, setIsBusy] = React.useState(false)
  const url = share ? `${window.location.origin}/r/${share.token}` : ""

  async function handleOpenChange(next: boolean) {
    setOpen(next)
    if (!next) return
    setShare(undefined)
    try {
      setShare(await getShare(id))
    } catch {
      toast.error("Não foi possível consultar o link.")
      setOpen(false)
    }
  }

  async function run(action: () => Promise<Share>, error: string) {
    setIsBusy(true)
    try {
      setShare(await action())
    } catch {
      toast.error(error)
    } finally {
      setIsBusy(false)
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      toast.success("Link copiado.")
    } catch {
      toast.error("Não foi possível copiar. Selecione o link e copie.")
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <Tip label="Compartilhar link">
        <DialogTrigger render={<Button variant={row ? "ghost" : "outline"} size={row ? "icon-sm" : "icon"} aria-label="Compartilhar link" />}>
          <Share2Icon />
        </DialogTrigger>
      </Tip>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Compartilhar informe</DialogTitle>
          <DialogDescription>
            Quem tiver o link vê os dados salvos do paciente sem login.{" "}
            {share ? `Vale até ${new Date(share.expiraEm).toLocaleDateString("pt-BR")}.` : `Vale por ${SHARE_DAYS} dias.`}
          </DialogDescription>
        </DialogHeader>
        {share === undefined ? (
          <Spinner className="mx-auto size-5" />
        ) : share === null ? (
          <Button disabled={isBusy} onClick={() => run(() => createShare(id), "Não foi possível criar o link.")}>
            {isBusy && <Spinner />}
            Criar link
          </Button>
        ) : (
          // two steps on purpose: phones only open the share menu straight from a tap
          <div className="flex min-w-0 flex-col gap-2">
            <Input readOnly value={url} aria-label="Link do informe" onFocus={(e) => e.target.select()} />
            <Button onClick={copy}>
              <CopyIcon data-icon="inline-start" />
              Copiar link
            </Button>
            {"share" in navigator && (
              <Button variant="outline" onClick={() => navigator.share({ url }).catch(() => undefined)}>
                <Share2Icon data-icon="inline-start" />
                Enviar
              </Button>
            )}
            <Button variant="outline" disabled={isBusy} onClick={() => run(async () => { await revokeShare(id); return null }, "Não foi possível anular o link.")}>
              <Trash2Icon data-icon="inline-start" />
              Anular link
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
