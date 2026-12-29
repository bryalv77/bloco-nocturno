import * as React from "react"
import { Pencil, PlusIcon, SearchIcon, Trash2 } from "lucide-react"
import { toast } from "sonner"

import { useDoctorNotes, useDoctores } from "@/hooks/useDoctores"
import { usePagination } from "@/hooks/usePagination"
import { fold } from "@/lib/evolucaoFilters"
import {
  addDoctor,
  deleteDoctor,
  updateDoctor,
  type DoctorEntry,
} from "@/lib/doctoresRepository"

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
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { BackButton } from "@/components/BackButton"
import { Pager } from "@/components/Pager"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

function AddDoctorDialog({ onAdded }: { onAdded?: () => void }) {
  const [open, setOpen] = React.useState(false)
  const [name, setName] = React.useState("")
  const [notes, setNotes] = React.useState("")
  const [error, setError] = React.useState("")
  const [isSaving, setIsSaving] = React.useState(false)

  function reset() {
    setName("")
    setNotes("")
    setError("")
    setIsSaving(false)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError("Informe o nome do médico.")
      return
    }
    setIsSaving(true)
    setError("")
    try {
      await addDoctor(trimmed, notes)
      toast.success("Médico adicionado.")
      onAdded?.()
      reset()
      setOpen(false)
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Não foi possível adicionar o médico."
      setError(message)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) reset()
      }}
    >
      <Tooltip>
        <TooltipTrigger render={<DialogTrigger render={<Button />} />}>
          <PlusIcon data-icon="inline-start" />
          Adicionar
        </TooltipTrigger>
        <TooltipContent>Cadastrar um novo médico</TooltipContent>
      </Tooltip>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adicionar médico</DialogTitle>
          <DialogDescription>
            Cadastre um novo médico para utilizar nos formulários de evolução.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <FieldGroup>
            <Field data-invalid={!!error}>
              <FieldLabel htmlFor="new-doctor-name">Nome</FieldLabel>
              <FieldContent>
                <Input
                  id="new-doctor-name"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    if (error) setError("")
                  }}
                  placeholder="Dr(a). Nome completo"
                  autoFocus
                />
                <FieldError>{error}</FieldError>
              </FieldContent>
            </Field>
            <Field>
              <FieldLabel htmlFor="new-doctor-notes">Notas</FieldLabel>
              <Textarea
                id="new-doctor-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Informações ou observações (opcional)"
                className="max-h-60"
              />
            </Field>
          </FieldGroup>
          <DialogFooter className="mt-6">
            <Tooltip>
              <TooltipTrigger
                render={
                  <DialogClose render={<Button type="button" variant="outline" />} />
                }
              >
                Cancelar
              </TooltipTrigger>
              <TooltipContent>Fechar sem adicionar</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger render={<Button type="submit" disabled={isSaving} />}>
                {isSaving && <Spinner />}
                {isSaving ? "Salvando..." : "Adicionar"}
              </TooltipTrigger>
              <TooltipContent>Salvar novo médico</TooltipContent>
            </Tooltip>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function EditDoctorDialog({
  doctor,
  savedNotes,
  onUpdated,
}: {
  doctor: DoctorEntry
  savedNotes: string | null
  onUpdated?: () => void
}) {
  const [open, setOpen] = React.useState(false)
  const [name, setName] = React.useState(doctor.name)
  const [notes, setNotes] = React.useState("")
  const [error, setError] = React.useState("")
  const [isSaving, setIsSaving] = React.useState(false)

  React.useEffect(() => {
    if (open) {
      setName(doctor.name)
      setNotes(savedNotes ?? "")
      setError("")
    }
  }, [open, doctor.name, savedNotes])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError("Informe o nome do médico.")
      return
    }
    if (trimmed === doctor.name && notes.trim() === savedNotes) {
      setOpen(false)
      return
    }
    setIsSaving(true)
    setError("")
    try {
      await updateDoctor(doctor.key, trimmed, notes)
      toast.success("Médico atualizado.")
      onUpdated?.()
      setOpen(false)
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Não foi possível atualizar o médico."
      setError(message)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger
          render={
            <DialogTrigger
              render={<Button variant="ghost" size="icon-sm" aria-label="Editar" />}
            />
          }
        >
          <Pencil />
        </TooltipTrigger>
        <TooltipContent>Editar médico</TooltipContent>
      </Tooltip>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar médico</DialogTitle>
          <DialogDescription>
            Atualize o nome e as notas do médico selecionado.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <FieldGroup>
            <Field data-invalid={!!error}>
              <FieldLabel htmlFor={`edit-doctor-${doctor.key}`}>Nome</FieldLabel>
              <FieldContent>
                <Input
                  id={`edit-doctor-${doctor.key}`}
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    if (error) setError("")
                  }}
                  autoFocus
                />
                <FieldError>{error}</FieldError>
              </FieldContent>
            </Field>
            <Field>
              <FieldLabel htmlFor={`edit-doctor-notes-${doctor.key}`}>Notas</FieldLabel>
              <Textarea
                id={`edit-doctor-notes-${doctor.key}`}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Informações ou observações (opcional)"
                className="max-h-60"
              />
            </Field>
          </FieldGroup>
          <DialogFooter className="mt-6">
            <Tooltip>
              <TooltipTrigger
                render={
                  <DialogClose render={<Button type="button" variant="outline" />} />
                }
              >
                Cancelar
              </TooltipTrigger>
              <TooltipContent>Fechar sem salvar</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger render={<Button type="submit" disabled={isSaving || savedNotes === null} />}>
                {isSaving ? "Salvando..." : "Salvar"}
              </TooltipTrigger>
              <TooltipContent>Salvar alterações do médico</TooltipContent>
            </Tooltip>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function DeleteDoctorDialog({
  doctor,
  onDeleted,
}: {
  doctor: DoctorEntry
  onDeleted?: () => void
}) {
  const [isDeleting, setIsDeleting] = React.useState(false)

  async function handleDelete() {
    setIsDeleting(true)
    try {
      await deleteDoctor(doctor.key)
      toast.success("Médico excluído.")
      onDeleted?.()
    } catch {
      toast.error("Não foi possível excluir o médico.")
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <AlertDialog>
      <Tooltip>
        <TooltipTrigger
          render={
            <AlertDialogTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={isDeleting}
                  aria-label="Excluir"
                />
              }
            />
          }
        >
          <Trash2 />
        </TooltipTrigger>
        <TooltipContent>Excluir médico</TooltipContent>
      </Tooltip>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir médico?</AlertDialogTitle>
          <AlertDialogDescription>
            Esta ação não pode ser desfeita. O médico{" "}
            <strong>{doctor.name}</strong> será removido da lista. Registros
            anteriores que usem este nome não serão alterados.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Tooltip>
            <TooltipTrigger render={<AlertDialogCancel />}>
              Cancelar
            </TooltipTrigger>
            <TooltipContent>Fechar sem excluir</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger
              render={
                <AlertDialogAction
                  variant="destructive"
                  onClick={handleDelete}
                  disabled={isDeleting}
                />
              }
            >
              {isDeleting ? "Excluindo..." : "Excluir"}
            </TooltipTrigger>
            <TooltipContent>Confirmar exclusão do médico</TooltipContent>
          </Tooltip>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function DoctoresAdminPage() {
  const doctors = useDoctores()
  const notes = useDoctorNotes()
  const [search, setSearch] = React.useState("")

  const filtered = doctors
    .filter((doctor) => fold(`${doctor.name} ${notes?.[doctor.key] ?? ""}`).includes(fold(search)))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))
  const pagination = usePagination(filtered)

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-3 py-3 sm:px-5 sm:py-5">
      <div className="flex items-center gap-2">
        <BackButton />
        <h1 className="flex-1 text-base font-semibold">Médicos</h1>
        <AddDoctorDialog />
      </div>
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          className="pl-8"
          placeholder="Buscar por nome ou notas..."
          aria-label="Buscar médico"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            pagination.setPage(1)
          }}
        />
      </div>

      {notes === null ? (
        <div className="flex flex-col gap-2" aria-busy="true">
          {Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-12" />)}
        </div>
      ) : filtered.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          {doctors.length === 0 ? "Nenhum médico cadastrado ainda." : "Nenhum médico encontrado."}
        </p>
      ) : (
        <>
          <ul className="divide-y rounded-lg border bg-card">
            {pagination.pageItems.map((doctor) => (
              <li key={doctor.key} className="flex items-center gap-1 py-2 pr-1 pl-3">
                <div className="min-w-0 flex-1">
                  <p className="font-medium break-words">{doctor.name}</p>
                  {notes[doctor.key] && (
                    <p className="line-clamp-3 text-xs break-words whitespace-pre-wrap text-muted-foreground">
                      {notes[doctor.key]}
                    </p>
                  )}
                </div>
                <EditDoctorDialog doctor={doctor} savedNotes={notes[doctor.key] ?? ""} />
                <DeleteDoctorDialog doctor={doctor} />
              </li>
            ))}
          </ul>
          <Pager {...pagination} onPage={pagination.setPage} />
        </>
      )}
    </div>
  )
}

export default DoctoresAdminPage
