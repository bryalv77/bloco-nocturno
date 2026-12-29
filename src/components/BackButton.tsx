import { ArrowLeftIcon } from "lucide-react"
import { Link } from "react-router-dom"

import { Button } from "@/components/ui/button"

export function BackButton({ to = "/admin" }: { to?: string }) {
  return (
    <Button
      variant="ghost"
      size="icon"
      nativeButton={false}
      render={<Link to={to} />}
      aria-label="Voltar"
      title="Voltar"
    >
      <ArrowLeftIcon />
    </Button>
  )
}
