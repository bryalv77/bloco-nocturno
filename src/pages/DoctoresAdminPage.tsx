import * as React from "react"
import { Pencil, Trash2 } from "lucide-react"
import { Link } from "react-router-dom"
import { toast } from "sonner"

import { useDoctorNotes, useDoctores } from "@/hooks/useDoctores"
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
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
        <TooltipTrigger render={<DialogTrigger render={<Button size="sm" />} />}>
          Adicionar médico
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

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="text-xl">Médicos</CardTitle>
            <p className="text-sm text-muted-foreground">
              Gerencie a lista de médicos utilizados nos formulários de
              evolução.
            </p>
          </div>
          <div className="flex gap-2">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button size="sm" variant="outline" render={<Link to="/admin" />} />
                }
              >
                Voltar
              </TooltipTrigger>
              <TooltipContent>Voltar para os registros</TooltipContent>
            </Tooltip>
            <AddDoctorDialog />
          </div>
        </CardHeader>
        <CardContent>
          {doctors.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Nenhum médico cadastrado ainda.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {doctors.map((doctor) => (
                  <TableRow key={doctor.key}>
                    <TableCell className="whitespace-normal">
                      {doctor.name}
                      {notes?.[doctor.key] && (
                        <p className="text-sm break-words whitespace-pre-wrap text-muted-foreground">
                          {notes[doctor.key]}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1.5">
                        <EditDoctorDialog
                          doctor={doctor}
                          savedNotes={notes && (notes[doctor.key] ?? "")}
                        />
                        <DeleteDoctorDialog doctor={doctor} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default DoctoresAdminPage
