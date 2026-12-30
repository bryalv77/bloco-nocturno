import * as React from "react"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ArrowUpDownIcon,
  FileDownIcon,
  FilterXIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"
import { Link, useNavigate } from "react-router-dom"
import { toast } from "sonner"

import {
  EMPTY_FILTERS,
  filterAndSort,
  SORT_OPTIONS,
  type Filters,
  type Sort,
  type SortKey,
} from "@/lib/evolucaoFilters"
import { deleteEvolucaoPhotoByUrl } from "@/lib/evolucaoPhotos"
import { deleteEvolucao, subscribeEvolucoes } from "@/lib/evolucaoRepository"
import { formatName } from "@/lib/formatName"
import { downloadEvolucaoPdf } from "@/lib/generateEvolucaoPdf"
import { cn } from "@/lib/utils"
import { Tip } from "@/components/Tip"
import { ShareDialog } from "@/components/ShareDialog"
import { FAB_CLASS } from "@/components/fab"
import type { EvolucaoRecord } from "@/types/evolucao"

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
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

const COLUMNS: SortKey[] = [
  "data",
  "paciente",
  "medicoResponsavel",
  "plantonista",
  "cirurgia",
  "fotos",
  "createdAt",
  "updatedAt",
]

function formatDisplayDate(isoDate: string): string {
  return isoDate ? isoDate.split("-").reverse().join("/") : "—"
}

function formatTimestamp(timestamp: number): string {
  return timestamp ? new Date(timestamp).toLocaleDateString("pt-BR") : "—"
}

function uniqueValues(records: EvolucaoRecord[], key: "medicoResponsavel" | "plantonista") {
  return [...new Set(records.map((r) => r[key]?.trim()).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, "pt-BR")
  )
}

function readListParams(): { filters: Filters; sort: Sort } {
  const params = new URLSearchParams(window.location.search)
  const key = params.get("orden")
  return {
    filters: Object.fromEntries(
      Object.keys(EMPTY_FILTERS).map((name) => [name, params.get(name) ?? ""])
    ) as Filters,
    sort: {
      key: key && key in SORT_OPTIONS ? (key as SortKey) : "data",
      dir: params.get("dir") === "asc" ? "asc" : "desc",
    },
  }
}

export function AdminListPage() {
  const navigate = useNavigate()
  const [records, setRecords] = React.useState<EvolucaoRecord[] | null>(null)
  const [deletingId, setDeletingId] = React.useState<string | null>(null)
  const [generatingId, setGeneratingId] = React.useState<string | null>(null)
  const initialParams = React.useMemo(readListParams, [])
  const [filters, setFilters] = React.useState<Filters>(initialParams.filters)
  const [sort, setSort] = React.useState<Sort>(initialParams.sort)
  const [showFilters, setShowFilters] = React.useState(false)
  const [showSearch, setShowSearch] = React.useState(false)

  React.useEffect(() => {
    return subscribeEvolucoes(setRecords)
  }, [])

  React.useEffect(() => {
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, value)
    })
    if (sort.key !== "data" || sort.dir !== "desc") {
      params.set("orden", sort.key)
      params.set("dir", sort.dir)
    }
    const query = params.toString()
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname)
  }, [filters, sort])

  const filtered = React.useMemo(
    () => filterAndSort(records ?? [], filters, sort),
    [records, filters, sort]
  )

  const activeFilters = Object.entries(filters).filter(
    ([key, value]) => key !== "search" && value
  ).length

  function setFilter(key: keyof Filters, value: string) {
    setFilters((prev) => ({ ...prev, [key]: value }))
  }

  function toggleSort(key: SortKey) {
    setSort((prev) => ({ key, dir: prev.key === key && prev.dir === "asc" ? "desc" : "asc" }))
  }

  async function handleDelete(record: EvolucaoRecord) {
    setDeletingId(record.id)
    const toastId = toast.loading("Excluindo registro...")
    try {
      await deleteEvolucao(record.id)
      await Promise.all(
        (record.fotos ?? []).map((url) => deleteEvolucaoPhotoByUrl(url).catch(() => undefined))
      )
      toast.success("Registro excluído.", { id: toastId })
    } catch {
      toast.error("Não foi possível excluir o registro.", { id: toastId })
    } finally {
      setDeletingId(null)
    }
  }

  async function handleDownload(record: EvolucaoRecord) {
    setGeneratingId(record.id)
    const toastId = toast.loading("Gerando PDF...")
    try {
      await downloadEvolucaoPdf(record)
      toast.success("PDF baixado.", { id: toastId })
    } catch {
      toast.error("Não foi possível gerar o PDF. Tente novamente.", { id: toastId })
    } finally {
      setGeneratingId(null)
    }
  }

  function actions(record: EvolucaoRecord) {
    return (
      <div className="flex justify-end gap-1.5">
        <Tip label="Editar evolução">
          <Button variant="ghost" size="icon-sm" nativeButton={false} render={<Link to={`/admin/${record.id}`} />} aria-label="Editar">
            <PencilIcon />
          </Button>
        </Tip>
        <Tip label="Baixar PDF">
          <Button variant="ghost" size="icon-sm" onClick={() => handleDownload(record)} disabled={generatingId === record.id} aria-label="Baixar PDF">
            {generatingId === record.id ? <Spinner /> : <FileDownIcon />}
          </Button>
        </Tip>
        <ShareDialog id={record.id} row />
        <AlertDialog>
          <Tip label="Excluir evolução">
            <AlertDialogTrigger
              render={<Button variant="ghost" size="icon-sm" disabled={deletingId === record.id} aria-label="Excluir" />}
            >
              {deletingId === record.id ? <Spinner /> : <Trash2Icon />}
            </AlertDialogTrigger>
          </Tip>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir evolução?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta ação não pode ser desfeita. O registro de {formatName(record.paciente)} será
                excluído permanentemente.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <Tip label="Fechar sem excluir">
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
              </Tip>
              <Tip label="Confirmar exclusão">
                <AlertDialogAction variant="destructive" onClick={() => handleDelete(record)}>
                  Excluir
                </AlertDialogAction>
              </Tip>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    )
  }

  function filterField(label: string, control: React.ReactNode) {
    return (
      <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-muted-foreground">
        {label}
        {control}
      </label>
    )
  }

  function doctorSelect(key: "medicoResponsavel" | "plantonista", label: string) {
    return filterField(
      label,
      <NativeSelect className="w-full" value={filters[key]} onChange={(e) => setFilter(key, e.target.value)}>
        <NativeSelectOption value="">Todos</NativeSelectOption>
        {uniqueValues(records ?? [], key).map((name) => (
          <NativeSelectOption key={name} value={name}>{name}</NativeSelectOption>
        ))}
      </NativeSelect>
    )
  }

  function textInput(key: keyof Filters, label: string, type = "text") {
    return filterField(
      label,
      <Input type={type} value={filters[key]} onChange={(e) => setFilter(key, e.target.value)} />
    )
  }

  return (
    <div className="flex w-full flex-col gap-3 px-3 pt-3 pb-28 sm:px-5 sm:pt-5">
      <div className="flex items-center gap-2">
        {showSearch ? (
          <Input
            // not type="search": its own clear cross would sit next to the close button
            inputMode="search"
            enterKeyHint="search"
            className="min-w-0 flex-1"
            placeholder="Buscar em tudo..."
            aria-label="Buscar"
            autoFocus
            value={filters.search}
            onChange={(e) => setFilter("search", e.target.value)}
          />
        ) : (
          <h1 className="min-w-0 flex-1 truncate text-base font-semibold">Evoluções registradas</h1>
        )}
        {records && filtered.length !== records.length && (
          <span className="shrink-0 text-sm text-muted-foreground">{filtered.length} de {records.length}</span>
        )}
        <Tip label={showSearch ? "Fechar busca" : "Buscar"}>
          <Button
            variant="outline"
            size="icon"
            aria-label={showSearch ? "Fechar busca" : "Buscar"}
            aria-expanded={showSearch}
            onClick={() => {
              // closing clears it, so no hidden search keeps filtering the list
              if (showSearch) setFilter("search", "")
              setShowSearch(!showSearch)
            }}
          >
            {showSearch ? <XIcon /> : <SearchIcon />}
          </Button>
        </Tip>
        <Tip label="Filtros e ordem">
          <Button variant={showFilters ? "secondary" : "outline"} size="icon" className="relative" onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters} aria-label="Filtros">
            <SlidersHorizontalIcon />
            {activeFilters > 0 && <span className="absolute -top-1.5 -right-1.5 rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{activeFilters}</span>}
          </Button>
        </Tip>
      </div>

      {showFilters && (
        <div className="grid grid-cols-2 gap-2 rounded-lg border bg-card p-3 md:grid-cols-4">
          {/* phones have no column headers to tap */}
          <div className="col-span-full flex gap-2 lg:hidden">
            <NativeSelect className="flex-1" aria-label="Ordenar por" value={sort.key} onChange={(e) => { setSort({ ...sort, key: e.target.value as SortKey }) }}>
              {COLUMNS.map((key) => (
                <NativeSelectOption key={key} value={key}>Ordenar: {SORT_OPTIONS[key]}</NativeSelectOption>
              ))}
            </NativeSelect>
            <Tip label={sort.dir === "asc" ? "Crescente" : "Decrescente"}>
              <Button variant="outline" size="icon" onClick={() => toggleSort(sort.key)} aria-label={sort.dir === "asc" ? "Crescente" : "Decrescente"}>
                {sort.dir === "asc" ? <ArrowUpIcon /> : <ArrowDownIcon />}
              </Button>
            </Tip>
          </div>
          {textInput("from", "De", "date")}
          {textInput("to", "Até", "date")}
          {textInput("paciente", "Paciente")}
          {textInput("cirurgia", "Cirurgia")}
          {doctorSelect("medicoResponsavel", "Médico responsável")}
          {doctorSelect("plantonista", "Plantonista")}
          {filterField(
            "Fotos",
            <NativeSelect className="w-full" value={filters.fotos} onChange={(e) => setFilter("fotos", e.target.value)}>
              <NativeSelectOption value="">Todas</NativeSelectOption>
              <NativeSelectOption value="com">Com fotos</NativeSelectOption>
              <NativeSelectOption value="sem">Sem fotos</NativeSelectOption>
            </NativeSelect>
          )}
          <Tip label="Limpar filtros">
            <Button variant="ghost" className="self-end" onClick={() => { setFilters(EMPTY_FILTERS) }}>
              <FilterXIcon data-icon="inline-start" />
              Limpar
            </Button>
          </Tip>
        </div>
      )}

      {records === null ? (
        <div className="flex flex-col gap-2" aria-busy="true">
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-14" />)}
        </div>
      ) : filtered.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">
          {records.length === 0 ? "Nenhuma evolução registrada ainda." : "Nenhum registro encontrado com esses filtros."}
        </p>
      ) : (
          <div className="rounded-lg border bg-card">
            <Table className="[&_td]:py-1">
              <TableHeader>
                <TableRow>
                  {COLUMNS.map((key) => (
                    <TableHead key={key} aria-sort={sort.key === key ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
                      <Tip label={`Ordenar por ${SORT_OPTIONS[key]}`}>
                        <button type="button" onClick={() => toggleSort(key)} className={cn("flex cursor-pointer items-center gap-1 rounded text-sm font-medium text-muted-foreground hover:text-foreground", sort.key === key && "text-foreground")}>
                          {SORT_OPTIONS[key]}
                          {sort.key !== key ? <ArrowUpDownIcon className="size-3 opacity-40" /> : sort.dir === "asc" ? <ArrowUpIcon className="size-3" /> : <ArrowDownIcon className="size-3" />}
                        </button>
                      </Tip>
                    </TableHead>
                  ))}
                  <TableHead className="text-right text-sm text-muted-foreground">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((record) => (
                  <TableRow key={record.id} className="cursor-pointer" onClick={() => navigate(`/admin/${record.id}`)}>
                    <TableCell className="tabular-nums">{formatDisplayDate(record.data)}</TableCell>
                    <TableCell className="font-medium lg:whitespace-normal">
                      {/* a real link, so keyboard and screen readers can open the record */}
                      <Link to={`/admin/${record.id}`} onClick={(e) => e.stopPropagation()}>
                        {formatName(record.paciente)}
                      </Link>
                    </TableCell>
                    <TableCell className="lg:whitespace-normal">{record.medicoResponsavel}</TableCell>
                    <TableCell className="lg:whitespace-normal">{record.plantonista}</TableCell>
                    <TableCell className="max-w-64 truncate">{record.cirurgia || "—"}</TableCell>
                    <TableCell className="tabular-nums">{record.fotos?.length ?? 0}</TableCell>
                    <TableCell className="tabular-nums">{formatTimestamp(record.createdAt)}</TableCell>
                    <TableCell className="tabular-nums">{formatTimestamp(record.updatedAt)}</TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>{actions(record)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

      )}

      <Tip label="Nova evolução">
        <Button size="icon" className={FAB_CLASS} nativeButton={false} render={<Link to="/" />} aria-label="Nova evolução">
          <PlusIcon />
        </Button>
      </Tip>
    </div>
  )
}
