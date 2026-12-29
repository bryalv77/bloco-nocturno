import * as React from "react"
import { ImagePlusIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { doctorFullName, parseDoctorName, type Gender } from "@/lib/doctorName"
import {
  addDoctor,
  doctorData,
  updateDoctor,
  type DoctorData,
  type DoctorEntry,
} from "@/lib/doctoresRepository"

import { Tip } from "@/components/Tip"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"

interface DoctorFormDialogProps {
  /** null creates a new doctor. */
  doctor: DoctorEntry | null
  savedNotes: string
  onClose: () => void
}

const NAME_FIELDS = [
  ["segundoNome", "Segundo nome"],
  ["sobrenome", "Sobrenome"],
  ["segundoSobrenome", "Segundo sobrenome"],
] as const

/** Mounted only while open, so its state always starts from the doctor. */
export function DoctorFormDialog({ doctor, savedNotes, onClose }: DoctorFormDialogProps) {
  const [data, setData] = React.useState<DoctorData>(() => doctorData(doctor ?? {}))
  const [notes, setNotes] = React.useState(savedNotes)
  const [photo, setPhoto] = React.useState<File>()
  const [error, setError] = React.useState("")
  const [isSaving, setIsSaving] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)

  const preview = React.useMemo(() => (photo ? URL.createObjectURL(photo) : data.foto), [photo, data.foto])
  React.useEffect(() => () => { if (photo) URL.revokeObjectURL(preview) }, [photo, preview])

  function set<K extends keyof DoctorData>(field: K, value: DoctorData[K]) {
    setData((prev) => ({ ...prev, [field]: value }))
    setError("")
  }

  // a full name typed into "Nome" is spread over the other fields, where it can be checked
  function spreadFullName() {
    if (NAME_FIELDS.some(([field]) => data[field])) return
    const parts = parseDoctorName(data.nome)
    if (!parts.genero && data.nome.trim().split(/\s+/).length < 3) return
    setData((prev) => ({ ...prev, ...parts, genero: parts.genero || prev.genero }))
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSaving(true)
    try {
      if (doctor) await updateDoctor(doctor.key, data, notes, photo)
      else await addDoctor(data, notes, photo)
      toast.success(doctor ? "Médico atualizado." : "Médico adicionado.")
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível salvar o médico.")
      setIsSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92svh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{doctor ? "Editar médico" : "Adicionar médico"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <FieldGroup className="gap-3 max-sm:**:data-[slot=input]:h-11">
            <div className="flex items-center gap-3">
              <Tip label="Escolher foto">
                <button type="button" aria-label="Escolher foto" onClick={() => inputRef.current?.click()} className="flex size-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-dashed text-muted-foreground">
                  {preview ? <img src={preview} alt="Foto do médico" className="size-full object-cover" /> : <ImagePlusIcon className="size-5" />}
                </button>
              </Tip>
              <p className="min-w-0 flex-1 font-medium break-words">{doctorFullName(data)}</p>
              {preview && (
                <Tip label="Remover foto">
                  <Button type="button" variant="outline" size="icon" aria-label="Remover foto" onClick={() => { setPhoto(undefined); set("foto", "") }}>
                    <Trash2Icon />
                  </Button>
                </Tip>
              )}
              <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { setPhoto(e.target.files?.[0]); e.target.value = "" }} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field className="col-span-2" data-invalid={!!error}>
                <FieldLabel htmlFor="doctor-nome">Nome *</FieldLabel>
                <Input id="doctor-nome" required value={data.nome} autoCapitalize="words" onChange={(e) => set("nome", e.target.value)} onBlur={spreadFullName} />
                <FieldError>{error}</FieldError>
              </Field>
              {NAME_FIELDS.map(([field, label]) => (
                <Field key={field}>
                  <FieldLabel htmlFor={`doctor-${field}`}>{label}</FieldLabel>
                  <Input id={`doctor-${field}`} value={data[field]} autoCapitalize="words" onChange={(e) => set(field, e.target.value)} />
                </Field>
              ))}
              <Field>
                <FieldLabel htmlFor="doctor-genero">Gênero</FieldLabel>
                <NativeSelect id="doctor-genero" className="w-full max-sm:*:h-11" value={data.genero} onChange={(e) => set("genero", e.target.value as Gender)}>
                  <NativeSelectOption value="">Não informado</NativeSelectOption>
                  <NativeSelectOption value="f">Feminino (Dra.)</NativeSelectOption>
                  <NativeSelectOption value="m">Masculino (Dr.)</NativeSelectOption>
                </NativeSelect>
              </Field>
              <Field className="col-span-2">
                <FieldLabel htmlFor="doctor-hospital">Hospital</FieldLabel>
                <Input id="doctor-hospital" value={data.hospital} onChange={(e) => set("hospital", e.target.value)} />
              </Field>
              <Field className="col-span-2">
                <FieldLabel htmlFor="doctor-notes">Notas</FieldLabel>
                <Textarea id="doctor-notes" value={notes} onChange={(e) => setNotes(e.target.value)} className="max-h-40" />
              </Field>
            </div>
          </FieldGroup>
          <DialogFooter className="mt-4">
            <Tip label="Fechar sem salvar">
              <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
            </Tip>
            <Tip label="Salvar médico">
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Spinner />}
                {isSaving ? "Salvando..." : "Salvar"}
              </Button>
            </Tip>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
