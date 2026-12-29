import * as React from "react"

import { getSharedReport } from "@/lib/evolucaoRepository"
import type { SharedReport } from "@/types/evolucao"

import { Spinner } from "@/components/ui/spinner"

/** Public, always white like the PDF, whatever the theme. */
export function SharedReportPage({ token }: { token: string }) {
  // undefined: loading. null: expired, revoked or wrong link.
  const [report, setReport] = React.useState<SharedReport | null>()

  React.useEffect(() => {
    getSharedReport(token).then(setReport, () => setReport(null))
  }, [token])

  const dados = report?.dados
  const rows = dados
    ? [
        ["Data", dados.data?.split("-").reverse().join("/")],
        ["Paciente", dados.paciente],
        ["Médico responsável", dados.medicoResponsavel],
        ["Plantonista", dados.plantonista],
        ["Cirurgia", dados.cirurgia],
      ].filter(([, value]) => value)
    : []
  const conduta = dados?.conduta?.split("\n").map((line) => line.trim()).filter(Boolean) ?? []

  return (
    <main className="min-h-svh bg-white px-4 py-6 text-neutral-900 [color-scheme:light]">
      {report === undefined ? (
        <Spinner className="mx-auto mt-24 size-6" />
      ) : !dados ? (
        <p className="mt-24 text-center">Este link expirou ou não existe.</p>
      ) : (
        <article className="mx-auto flex max-w-2xl flex-col gap-5">
          <header className="flex items-center gap-3">
            {dados.logo && <img src={dados.logo} alt="Logo do hospital" className="h-12 w-auto max-w-24 object-contain" />}
            <h1 className="text-xl font-semibold">Evolução – Plantão Noturno</h1>
          </header>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg border border-neutral-200 p-3 text-sm">
            {rows.map(([label, value]) => (
              <React.Fragment key={label}>
                <dt className="text-neutral-500">{label}</dt>
                <dd className="font-medium break-words">{value}</dd>
              </React.Fragment>
            ))}
          </dl>
          {dados.evolucao && <Section title="Evolução"><p className="whitespace-pre-wrap">{dados.evolucao}</p></Section>}
          {conduta.length > 0 && (
            <Section title="Conduta">
              <ul className="list-disc pl-5">{conduta.map((line, i) => <li key={i}>{line}</li>)}</ul>
            </Section>
          )}
          {dados.observacoes && <Section title="Observações"><p className="whitespace-pre-wrap">{dados.observacoes}</p></Section>}
          {(dados.fotos?.length ?? 0) > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {dados.fotos.map((src, i) => (
                <a key={src} href={src} target="_blank" rel="noreferrer">
                  <img src={src} alt={`Foto ${i + 1}`} className="w-full rounded-md border border-neutral-200" />
                </a>
              ))}
            </div>
          )}
        </article>
      )}
    </main>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-1 break-words">
      <h2 className="font-semibold">{title}</h2>
      {children}
    </section>
  )
}
