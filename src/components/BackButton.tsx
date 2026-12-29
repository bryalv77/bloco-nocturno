import { ArrowLeftIcon } from "lucide-react"
import { Link } from "react-router-dom"

import { Tip } from "@/components/Tip"
import { Button } from "@/components/ui/button"

export function BackButton({ to = "/admin" }: { to?: string }) {
  return (
    <Tip label="Voltar">
      <Button
        variant="ghost"
        size="icon"
        nativeButton={false}
        render={<Link to={to} />}
        aria-label="Voltar"
       
      >
        <ArrowLeftIcon />
      </Button>
    </Tip>
  )
}
