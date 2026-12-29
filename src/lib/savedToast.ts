import { toast } from "sonner"

import { downloadEvolucaoPdf, printEvolucaoPdf } from "@/lib/generateEvolucaoPdf"
import type { EvolucaoFormData } from "@/types/evolucao"

/** "Saved" toast that lets the user decide what to do with the report. */
export function savedToast(message: string, data: EvolucaoFormData) {
  const run = (action: (data: EvolucaoFormData) => Promise<void>, error: string) =>
    (event: { preventDefault: () => void }) => {
      event.preventDefault() // keeps the toast after the PDF; sonner always closes it on "cancel"
      action(data).catch(() => toast.error(error))
    }

  toast.success(message, {
    duration: 15_000,
    cancel: { label: "Imprimir", onClick: run(printEvolucaoPdf, "Não foi possível abrir a impressão. Tente novamente.") },
    action: { label: "Baixar PDF", onClick: run(downloadEvolucaoPdf, "Não foi possível gerar o PDF. Tente novamente.") },
  })
}
