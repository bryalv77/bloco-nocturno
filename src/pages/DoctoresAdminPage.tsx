import * as React from "react"
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, FilterXIcon, PencilIcon, PlusIcon, SearchIcon, SlidersHorizontalIcon, Trash2Icon, UserIcon, XIcon } from "lucide-react"
import { toast } from "sonner"

import { useDoctorNotes, useDoctores } from "@/hooks/useDoctores"
import { deleteDoctor, type DoctorEntry } from "@/lib/doctoresRepository"
import { fold } from "@/lib/evolucaoFilters"
import { cn } from "@/lib/utils"

import { DoctorFormDialog } from "@/components/DoctorFormDialog"
import { FAB_CLASS } from "@/components/fab"
import { Tip } from "@/components/Tip"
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

const COLUMNS = [
  { key: "name", label: "Nome", sortable: true },
  { key: "genero", label: "Gênero", sortable: true },
  { key: "hospital", label: "Hospital", sortable: true },
  { key: "createdAt", label: "Criado em", sortable: true },
  { key: "updatedAt", label: "Atualizado em", sortable: true },
  { key: "notes", label: "Notas", sortable: false },
] as const

type SortKey = "name" | "genero" | "hospital" | "createdAt" | "updatedAt"

const GENDERS = { f: "Feminino", m: "Masculino", "": "—" }

const EMPTY_FILTERS = { genero: "", hospital: "", from: "", to: "" }

/** Local calendar day, comparable with the value of a date input. */
const isoDay = (timestamp: number) => new Date(timestamp).toLocaleDateString("sv-SE")

function filterField(label: string, control: React.ReactNode) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-muted-foreground">
      {label}
      {control}
    </label>
  )
}

function formatTimestamp(timestamp: number): string {
  return timestamp ? new Date(timestamp).toLocaleDateString("pt-BR") : "—"
}

function compare(a: DoctorEntry, b: DoctorEntry, key: SortKey): number {
  if (key === "createdAt" || key === "updatedAt") return a[key] - b[key]
  // sorting by name ignores the title, which is not part of it
  const value = (d: DoctorEntry) => (key === "name" ? `${d.nome} ${d.sobrenome}` : d[key])
  return value(a).localeCompare(value(b), "pt-BR")
}

function DeleteDoctorButton({ doctor }: { doctor: DoctorEntry }) {
  const [isDeleting, setIsDeleting] = React.useState(false)

  async function handleDelete() {
    setIsDeleting(true)
    try {
      await deleteDoctor(doctor)
      toast.success("Médico excluído.")
    } catch {
      toast.error("Não foi possível excluir o médico.")
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <AlertDialog>
      <Tip label="Excluir médico">
        <AlertDialogTrigger render={<Button variant="ghost" size="icon-sm" disabled={isDeleting} aria-label="Excluir" />}>
          {isDeleting ? <Spinner /> : <Trash2Icon />}
        </AlertDialogTrigger>
      </Tip>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir médico?</AlertDialogTitle>
          <AlertDialogDescription>
            {doctor.name} sairá da lista. Os registros já salvos mantêm o nome.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={handleDelete}>Excluir</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

function readDoctorParams(): {
  search: string
  filters: typeof EMPTY_FILTERS
  sort: { key: SortKey; dir: 1 | -1 }
} {
  const params = new URLSearchParams(window.location.search)
  const key = params.get("orden")
  const sortableKeys: SortKey[] = ["name", "genero", "hospital", "createdAt", "updatedAt"]
  return {
    search: params.get("q") ?? "",
    filters: {
      genero: params.get("genero") ?? "",
      hospital: params.get("hospital") ?? "",
      from: params.get("from") ?? "",
      to: params.get("to") ?? "",
    },
    sort: {
      key: key && sortableKeys.includes(key as SortKey) ? (key as SortKey) : "createdAt",
      dir: params.get("dir") === "asc" ? 1 : -1,
    },
  }
}

export function DoctoresAdminPage() {
  const doctors = useDoctores()
  const notes = useDoctorNotes()
  const initialParams = React.useMemo(readDoctorParams, [])
  const [search, setSearch] = React.useState(initialParams.search)
  const [filters, setFilters] = React.useState(initialParams.filters)
  const [sort, setSort] = React.useState<{ key: SortKey; dir: 1 | -1 }>(initialParams.sort)
  const [showFilters, setShowFilters] = React.useState(false)
  const [showSearch, setShowSearch] = React.useState(false)
  // undefined: closed. null: new doctor.
  const [editing, setEditing] = React.useState<DoctorEntry | null>()

  React.useEffect(() => {
    const params = new URLSearchParams()
    if (search) params.set("q", search)
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, value)
    })
    if (sort.key !== "createdAt" || sort.dir !== -1) {
      params.set("orden", sort.key)
      params.set("dir", sort.dir === 1 ? "asc" : "desc")
    }
    const query = params.toString()
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname)
  }, [search, filters, sort])

  const filtered = doctors
    .filter(
      (d) =>
        fold(`${d.name} ${d.hospital} ${notes?.[d.key] ?? ""}`).includes(fold(search)) &&
        (!filters.genero || (d.genero || "sem") === filters.genero) &&
        (!filters.hospital || d.hospital === filters.hospital) &&
        (!filters.from || isoDay(d.createdAt) >= filters.from) &&
        (!filters.to || isoDay(d.createdAt) <= filters.to)
    )
    .sort((a, b) => compare(a, b, sort.key) * sort.dir)

  const activeFilters = Object.values(filters).filter(Boolean).length
  const hospitals = [...new Set(doctors.map((d) => d.hospital).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR"))
  const setFilter = (key: keyof typeof EMPTY_FILTERS, value: string) => setFilters((prev) => ({ ...prev, [key]: value }))
  const direction = sort.dir === 1 ? "Crescente" : "Decrescente"

  return (
    <div className="flex w-full flex-col gap-3 px-3 pt-3 pb-28 sm:px-5 sm:pt-5">
      <div className="flex items-center gap-2">
        {showSearch ? (
          <Input
            // not type="search": its own clear cross would sit next to the close button
            inputMode="search"
            enterKeyHint="search"
            className="min-w-0 flex-1"
            placeholder="Buscar por nome, hospital ou notas..."
            aria-label="Buscar médico"
            autoFocus
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        ) : (
          <h1 className="min-w-0 flex-1 truncate text-base font-semibold">Médicos</h1>
        )}
        {filtered.length !== doctors.length && (
          <span className="shrink-0 text-sm text-muted-foreground">{filtered.length} de {doctors.length}</span>
        )}
        <Tip label={showSearch ? "Fechar busca" : "Buscar"}>
          <Button
            variant="outline"
            size="icon"
            aria-label={showSearch ? "Fechar busca" : "Buscar"}
            aria-expanded={showSearch}
            onClick={() => {
              // closing clears it, so no hidden search keeps filtering the list
              if (showSearch) setSearch("")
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
          {/* phones show few column headers */}
          <div className="col-span-full flex gap-2 lg:hidden">
            <NativeSelect className="flex-1" aria-label="Ordenar por" value={sort.key} onChange={(e) => setSort({ ...sort, key: e.target.value as SortKey })}>
              {COLUMNS.filter((c) => c.sortable).map(({ key, label }) => (
                <NativeSelectOption key={key} value={key}>Ordenar: {label}</NativeSelectOption>
              ))}
            </NativeSelect>
            <Tip label={direction}>
              <Button variant="outline" size="icon" onClick={() => setSort({ ...sort, dir: sort.dir === 1 ? -1 : 1 })} aria-label={direction}>
                {sort.dir === 1 ? <ArrowUpIcon /> : <ArrowDownIcon />}
              </Button>
            </Tip>
          </div>
          {filterField("Criado de", <Input type="date" value={filters.from} onChange={(e) => setFilter("from", e.target.value)} />)}
          {filterField("Criado até", <Input type="date" value={filters.to} onChange={(e) => setFilter("to", e.target.value)} />)}
          {filterField(
            "Gênero",
            <NativeSelect className="w-full" value={filters.genero} onChange={(e) => setFilter("genero", e.target.value)}>
              <NativeSelectOption value="">Todos</NativeSelectOption>
              <NativeSelectOption value="f">Feminino</NativeSelectOption>
              <NativeSelectOption value="m">Masculino</NativeSelectOption>
              <NativeSelectOption value="sem">Não informado</NativeSelectOption>
            </NativeSelect>
          )}
          {filterField(
            "Hospital",
            <NativeSelect className="w-full" value={filters.hospital} onChange={(e) => setFilter("hospital", e.target.value)}>
              <NativeSelectOption value="">Todos</NativeSelectOption>
              {hospitals.map((name) => (
                <NativeSelectOption key={name} value={name}>{name}</NativeSelectOption>
              ))}
            </NativeSelect>
          )}
          <Tip label="Limpar filtros">
            <Button variant="ghost" className="self-end" onClick={() => setFilters(EMPTY_FILTERS)}>
              <FilterXIcon data-icon="inline-start" />
              Limpar
            </Button>
          </Tip>
        </div>
      )}

      {notes === null ? (
        <div className="flex flex-col gap-2" aria-busy="true">
          {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-10" />)}
        </div>
      ) : filtered.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          {doctors.length === 0 ? "Nenhum médico cadastrado ainda." : "Nenhum médico encontrado."}
        </p>
      ) : (
        <div className="rounded-lg border bg-card">
          <Table className="[&_td]:py-1">
            <TableHeader>
              <TableRow>
                {COLUMNS.map(({ key, label, sortable }) => (
                  <TableHead key={key} aria-sort={sort.key === key ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
                    {sortable ? (
                      <Tip label={`Ordenar por ${label}`}>
                        <button type="button" onClick={() => setSort({ key: key as SortKey, dir: sort.key === key && sort.dir === 1 ? -1 : 1 })} className={cn("flex cursor-pointer items-center gap-1 rounded text-sm font-medium text-muted-foreground hover:text-foreground", sort.key === key && "text-foreground")}>
                          {label}
                          {sort.key !== key ? <ArrowUpDownIcon className="size-3 opacity-40" /> : sort.dir === 1 ? <ArrowUpIcon className="size-3" /> : <ArrowDownIcon className="size-3" />}
                        </button>
                      </Tip>
                    ) : (
                      <span className="text-sm text-muted-foreground">{label}</span>
                    )}
                  </TableHead>
                ))}
                <TableHead className="text-right text-sm text-muted-foreground">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((doctor) => (
                <TableRow key={doctor.key} className="cursor-pointer" onClick={() => setEditing(doctor)}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <span className="flex size-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-muted-foreground">
                        {doctor.foto ? <img src={doctor.foto} alt="" className="size-full object-cover" /> : <UserIcon className="size-4" />}
                      </span>
                      <span className="font-medium">{doctor.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>{GENDERS[doctor.genero]}</TableCell>
                  <TableCell>{doctor.hospital || "—"}</TableCell>
                  <TableCell className="tabular-nums">{formatTimestamp(doctor.createdAt)}</TableCell>
                  <TableCell className="tabular-nums">{formatTimestamp(doctor.updatedAt)}</TableCell>
                  <TableCell className="max-w-64 truncate">{notes[doctor.key] || "—"}</TableCell>
                  {/* portalled dialogs still bubble their clicks to the row */}
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex justify-end gap-1.5">
                      <Tip label="Editar médico">
                        <Button variant="ghost" size="icon-sm" aria-label="Editar" onClick={() => setEditing(doctor)}>
                          <PencilIcon />
                        </Button>
                      </Tip>
                      <DeleteDoctorButton doctor={doctor} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Tip label="Adicionar médico">
        <Button size="icon" className={FAB_CLASS} aria-label="Adicionar médico" onClick={() => setEditing(null)}>
          <PlusIcon />
        </Button>
      </Tip>

      {editing !== undefined && notes !== null && (
        <DoctorFormDialog doctor={editing} savedNotes={editing ? (notes[editing.key] ?? "") : ""} onClose={() => setEditing(undefined)} />
      )}
    </div>
  )
}

export default DoctoresAdminPage
