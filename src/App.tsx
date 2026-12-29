import { Navigate, Route, Routes } from "react-router-dom"

import { AppHeader } from "@/components/layout/AppHeader"
import { ProtectedRoute } from "@/components/ProtectedRoute"
import { TooltipProvider } from "@/components/ui/tooltip"
import { EvolucaoFormPage } from "@/pages/EvolucaoFormPage"
import { LoginPage } from "@/pages/LoginPage"
import { AdminListPage } from "@/pages/AdminListPage"
import { AdminEditPage } from "@/pages/AdminEditPage"
import { DoctoresAdminPage } from "@/pages/DoctoresAdminPage"
import { SettingsPage } from "@/pages/SettingsPage"

function App() {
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
            <Route path="/admin/ajustes" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </TooltipProvider>
  )
}

export default App
