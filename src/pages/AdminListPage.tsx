import * as React from "react"
import { Pencil, Trash2 } from "lucide-react"
import { Link } from "react-router-dom"
import { toast } from "sonner"

import { deleteEvolucaoPhotoByUrl } from "@/lib/evolucaoPhotos"
import { deleteEvolucao, subscribeEvolucoes } from "@/lib/evolucaoRepository"
import { downloadEvolucaoPdf } from "@/lib/generateEvolucaoPdf"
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
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Card, CardContent } from "@/components/ui/card"

function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return "—"
  const [year, month, day] = isoDate.split("-")
  if (!year || !month || !day) return isoDate
  return `${day}/${month}/${year}`
}

export function AdminListPage() {
  const [records, setRecords] = React.useState<EvolucaoRecord[] | null>(null)
  const [deletingId, setDeletingId] = React.useState<string | null>(null)
  const [generatingId, setGeneratingId] = React.useState<string | null>(null)

  React.useEffect(() => {
    return subscribeEvolucoes(setRecords)
  }, [])

  async function handleDelete(record: EvolucaoRecord) {
    setDeletingId(record.id)
    try {
      await deleteEvolucao(record.id)
      await Promise.all(
        (record.fotos ?? []).map((url) =>
          deleteEvolucaoPhotoByUrl(url).catch(() => undefined)
        )
      )
      toast.success("Registro excluído.")
    } catch {
      toast.error("Não foi possível excluir o registro.")
    } finally {
      setDeletingId(null)
    }
  }

  async function handleDownload(record: EvolucaoRecord) {
    setGeneratingId(record.id)
    try {
      await downloadEvolucaoPdf(record)
    } catch {
      toast.error("Não foi possível gerar o PDF. Tente novamente.")
    } finally {
      setGeneratingId(null)
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-2 py-4 sm:px-2">
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-xl font-medium text-foreground">
          Evoluções registradas
        </h1>
        <div className="flex gap-2 flex-col sm:flex-row">
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  size="sm"
                  variant="outline"
                  render={<Link to="/admin/doctores" />}
                />
              }
            >
              Gerenciar médicos
            </TooltipTrigger>
            <TooltipContent>Ver e editar a lista de médicos</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger render={<Button size="sm" render={<Link to="/" />} />}>
              Nova evolução
            </TooltipTrigger>
            <TooltipContent>Criar um novo registro de evolução</TooltipContent>
          </Tooltip>
        </div>
      </div>

      {records === null ? (
        <div className="flex justify-center py-16">
          <Spinner className="size-6" />
        </div>
      ) : records.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">
          Nenhuma evolução registrada ainda.
        </p>
      ) : (
        <Card className="p-0">
        <CardContent className="p-0">
          
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data</TableHead>
              <TableHead>Paciente</TableHead>
              <TableHead>Médico Responsável</TableHead>
              <TableHead>Plantonista</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {records.map((record) => (
              <TableRow key={record.id}>
                <TableCell>{formatDisplayDate(record.data)}</TableCell>
                <TableCell>{record.paciente}</TableCell>
                <TableCell>{record.medicoResponsavel}</TableCell>
                <TableCell>{record.plantonista}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1.5">
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            render={<Link to={`/admin/${record.id}`} />}
                            aria-label="Editar"
                          />
                        }
                      >
                        <Pencil />
                      </TooltipTrigger>
                      <TooltipContent>Editar evolução</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDownload(record)}
                            disabled={generatingId === record.id}
                          />
                        }
                      >
                        {generatingId === record.id ? (
                          <Spinner className="size-4" />
                        ) : (
                          "PDF"
                        )}
                      </TooltipTrigger>
                      <TooltipContent>Baixar PDF da evolução</TooltipContent>
                    </Tooltip>
                    <AlertDialog>
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <AlertDialogTrigger
                              render={
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  disabled={deletingId === record.id}
                                  aria-label="Excluir"
                                />
                              }
                            />
                          }
                        >
                          <Trash2 />
                        </TooltipTrigger>
                        <TooltipContent>Excluir evolução</TooltipContent>
                      </Tooltip>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Excluir evolução?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta ação não pode ser desfeita. O registro de{" "}
                            {record.paciente} será excluído permanentemente.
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
                                  onClick={() => handleDelete(record)}
                                />
                              }
                            >
                              Excluir
                            </TooltipTrigger>
                            <TooltipContent>Confirmar exclusão do registro</TooltipContent>
                          </Tooltip>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        </CardContent>
        </Card>
      )}
    </div>
  )
}
