import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

interface PagerProps {
  page: number
  pageCount: number
  total: number
  pageSize: number
  onPage: (page: number) => void
}

export function Pager({ page, pageCount, total, pageSize, onPage }: PagerProps) {
  if (total === 0) return null
  return (
    <nav
      aria-label="Paginação"
      className="flex items-center justify-between gap-3 text-sm text-muted-foreground"
    >
      <span>
        {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} de {total}
      </span>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="icon" onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Página anterior">
          <ChevronLeftIcon />
        </Button>
        <span className="tabular-nums">{page}/{pageCount}</span>
        <Button variant="outline" size="icon" onClick={() => onPage(page + 1)} disabled={page >= pageCount} aria-label="Próxima página">
          <ChevronRightIcon />
        </Button>
      </div>
    </nav>
  )
}
