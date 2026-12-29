import { Navigate, Route, Routes, useMatch } from "react-router-dom"

import { AppHeader } from "@/components/layout/AppHeader"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { TooltipProvider } from "@/components/ui/tooltip"
import { EvolucaoFormPage } from "@/pages/EvolucaoFormPage"
import { LoginPage } from "@/pages/LoginPage"
import { AdminListPage } from "@/pages/AdminListPage"
import { AdminEditPage } from "@/pages/AdminEditPage"
import { DoctoresAdminPage } from "@/pages/DoctoresAdminPage"
import { SharedReportPage } from "@/pages/SharedReportPage"

function App() {
  // public link: no header, no login
  const shared = useMatch("/r/:token")
  if (shared) return <SharedReportPage token={shared.params.token!} />

  return (
    <TooltipProvider>
      <AppHeader />
      <main className="flex flex-1 flex-col">
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<EvolucaoFormPage />} />
            <Route path="/admin" element={<AdminListPage />} />
            <Route path="/admin/:id" element={<AdminEditPage />} />
            <Route path="/admin/doctores" element={<DoctoresAdminPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </TooltipProvider>
  )
}

export default App
