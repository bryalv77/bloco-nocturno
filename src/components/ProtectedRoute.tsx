import { LogOutIcon, ShieldAlertIcon } from "lucide-react"
import { Navigate, Outlet, useLocation } from "react-router-dom"

import { useAuth } from "@/contexts/AuthContext"
import { Tip } from "@/components/Tip"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

export function ProtectedRoute() {
  const { user, isAdmin, isLoading, logout } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center py-24">
        <Spinner className="size-6 text-primary" />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  if (!isAdmin) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-16 text-center">
        <ShieldAlertIcon className="size-8 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          {user.email} não tem permissão de administrador.
        </p>
        <Tip label="Encerrar sessão">
          <Button variant="outline" onClick={logout}>
            <LogOutIcon data-icon="inline-start" />
            Sair
          </Button>
        </Tip>
      </div>
    )
  }

  return <Outlet />
}
