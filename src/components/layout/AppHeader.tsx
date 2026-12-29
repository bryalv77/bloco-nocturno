import {
  ClipboardListIcon,
  FilePlus2Icon,
  LogOutIcon,
  MoonStarIcon,
  StethoscopeIcon,
} from "lucide-react"
import { Link, NavLink, useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { useAuth } from "@/contexts/AuthContext"
import { cn } from "@/lib/utils"
import { Tip } from "@/components/Tip"
import { Button, buttonVariants } from "@/components/ui/button"
import { ThemeToggle } from "@/components/layout/ThemeToggle"

const LINKS = [
  { to: "/", label: "Nova", icon: FilePlus2Icon },
  { to: "/admin", label: "Registros", icon: ClipboardListIcon },
  { to: "/admin/doctores", label: "Médicos", icon: StethoscopeIcon },
]

export function AppHeader() {
  const { user, isAdmin, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    toast.success("Sessão encerrada.")
    navigate("/login")
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-1 border-b bg-background/85 px-2 backdrop-blur sm:px-5">
      <Link to="/" aria-label="Início" className="hidden items-center sm:flex">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <MoonStarIcon className="size-3.5" />
        </span>
      </Link>
      <nav className="flex flex-1 items-center gap-0.5 sm:justify-end">
        {user && isAdmin &&
          LINKS.map(({ to, label, icon: Icon }) => (
            <Tip key={to} label={label}>
              <NavLink
                to={to}
                end={to === "/" || to === "/admin"}
                className={({ isActive }) =>
                  cn(
                    buttonVariants({ variant: "ghost", size: "sm" }),
                    // icon over label on phones, so all of them fit in 320px
                    "h-12 flex-1 flex-col gap-0.5 px-1 text-xs text-muted-foreground sm:h-9 sm:flex-none sm:flex-row sm:gap-1.5 sm:px-2.5 sm:text-sm",
                    isActive && "bg-muted text-foreground"
                  )
                }
              >
                <Icon />
                <span>{label}</span>
              </NavLink>
            </Tip>
          ))}
        <ThemeToggle />
        {user && (
          <Tip label="Sair">
            <Button variant="ghost" size="icon" onClick={handleLogout} aria-label="Sair">
              <LogOutIcon />
            </Button>
          </Tip>
        )}
      </nav>
    </header>
  )
}
