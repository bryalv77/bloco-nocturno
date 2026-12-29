import * as React from "react"
import { ArrowDownIcon, ArrowUpDownIcon, ArrowUpIcon, PencilIcon, PlusIcon, SearchIcon, Trash2Icon, UserIcon } from "lucide-react"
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
        <AlertDialogTrigger render={<Button size="icon-sm" disabled={isDeleting} aria-label="Excluir" />}>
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

export function DoctoresAdminPage() {
  const doctors = useDoctores()
  const notes = useDoctorNotes()
  const [search, setSearch] = React.useState("")
  const [sort, setSort] = React.useState<{ key: SortKey; dir: 1 | -1 }>({ key: "createdAt", dir: 1 })
  // undefined: closed. null: new doctor.
  const [editing, setEditing] = React.useState<DoctorEntry | null>()

  const filtered = doctors
    .filter((d) => fold(`${d.name} ${d.hospital} ${notes?.[d.key] ?? ""}`).includes(fold(search)))
    .sort((a, b) => compare(a, b, sort.key) * sort.dir)

  return (
    <div className="flex w-full flex-col gap-3 px-3 pt-3 pb-28 sm:px-5 sm:pt-5">
      <h1 className="sr-only">Médicos</h1>
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" className="pl-8" placeholder="Buscar por nome, hospital ou notas..." aria-label="Buscar médico" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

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
                        <Button size="icon-sm" aria-label="Editar" onClick={() => setEditing(doctor)}>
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
