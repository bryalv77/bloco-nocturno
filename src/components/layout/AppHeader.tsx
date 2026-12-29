import {
  ClipboardListIcon,
  FilePlus2Icon,
  LogOutIcon,
  MoonStarIcon,
  SettingsIcon,
  StethoscopeIcon,
} from "lucide-react"
import { Link, NavLink, useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { useAuth } from "@/contexts/AuthContext"
import { cn } from "@/lib/utils"
import { Button, buttonVariants } from "@/components/ui/button"
import { ThemeToggle } from "@/components/layout/ThemeToggle"

const LINKS = [
  { to: "/", label: "Nova", icon: FilePlus2Icon },
  { to: "/admin", label: "Registros", icon: ClipboardListIcon },
  { to: "/admin/doctores", label: "Médicos", icon: StethoscopeIcon },
  { to: "/admin/ajustes", label: "Ajustes", icon: SettingsIcon },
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
    <header className="sticky top-0 z-30 flex h-12 items-center justify-between gap-2 border-b bg-background/85 px-3 backdrop-blur sm:px-5">
      <Link to="/" className="flex min-w-0 items-center gap-2 font-medium text-foreground">
        <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <MoonStarIcon className="size-3.5" />
        </span>
        <span className="hidden truncate text-sm md:inline">Evolução Plantão Noturno</span>
      </Link>
      <nav className="flex items-center gap-0.5">
        {user && isAdmin &&
          LINKS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/" || to === "/admin"}
              aria-label={label}
              title={label}
              className={({ isActive }) =>
                cn(
                  buttonVariants({ variant: "ghost", size: "sm" }),
                  "h-9 min-w-9 gap-1.5 text-muted-foreground",
                  isActive && "bg-muted text-foreground"
                )
              }
            >
              <Icon />
              {/* "Nova" keeps its label on phones; the other icons are clear enough */}
              <span className={cn(to !== "/" && "hidden sm:inline")}>{label}</span>
            </NavLink>
          ))}
        <ThemeToggle />
        {user && (
          <Button variant="ghost" size="icon" onClick={handleLogout} aria-label="Sair" title="Sair">
            <LogOutIcon />
          </Button>
        )}
      </nav>
    </header>
  )
}
