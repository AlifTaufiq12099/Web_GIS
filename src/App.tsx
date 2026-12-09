import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppFooter } from './components/layout/AppFooter'
import { AppHeader } from './components/layout/AppHeader'
import { ScrollToTop } from './components/layout/ScrollToTop'
import { AuthProvider, useAuth } from './data/auth'
import { Beranda } from './pages/Beranda'
import { EditData } from './pages/EditData'
import { KatalogData } from './pages/KatalogData'
import { LoginAdmin } from './pages/LoginAdmin'
import { PetaInteraktif } from './pages/PetaInteraktif'
import { TambahData } from './pages/TambahData'
import { Tentang } from './pages/Tentang'

function RequireAdmin({ children }: { children: ReactNode }) {
  const { isAdmin, checking } = useAuth()
  const location = useLocation()

  if (checking) {
    return (
      <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center font-body-sm text-body-sm text-on-surface-variant">
        Memeriksa sesi admin…
      </div>
    )
  }

  if (!isAdmin) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  }

  return <>{children}</>
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <ScrollToTop />
        <AppHeader />
        <main className="pt-16">
          <Routes>
            <Route path="/" element={<Beranda />} />
            <Route path="/peta" element={<PetaInteraktif />} />
            <Route path="/katalog" element={<KatalogData />} />
            <Route path="/login" element={<LoginAdmin />} />
            <Route
              path="/tambah"
              element={
                <RequireAdmin>
                  <TambahData />
                </RequireAdmin>
              }
            />
            <Route
              path="/edit/:code"
              element={
                <RequireAdmin>
                  <EditData />
                </RequireAdmin>
              }
            />
            <Route path="/tentang" element={<Tentang />} />
            <Route path="*" element={<Beranda />} />
          </Routes>
        </main>
        <AppFooter />
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
