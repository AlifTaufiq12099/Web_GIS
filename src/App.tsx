import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppFooter } from './components/layout/AppFooter'
import { AppHeader } from './components/layout/AppHeader'
import { ScrollToTop } from './components/layout/ScrollToTop'
import { CRUD_ENABLED } from './data/config'
import { Beranda } from './pages/Beranda'
import { EditData } from './pages/EditData'
import { KatalogData } from './pages/KatalogData'
import { PetaInteraktif } from './pages/PetaInteraktif'
import { TambahData } from './pages/TambahData'
import { Tentang } from './pages/Tentang'

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AppHeader />
      <main className="pt-16">
        <Routes>
          <Route path="/" element={<Beranda />} />
          <Route path="/peta" element={<PetaInteraktif />} />
          <Route path="/katalog" element={<KatalogData />} />
          <Route path="/tambah" element={CRUD_ENABLED ? <TambahData /> : <Navigate to="/peta" replace />} />
          <Route path="/edit/:code" element={CRUD_ENABLED ? <EditData /> : <Navigate to="/peta" replace />} />
          <Route path="/tentang" element={<Tentang />} />
          <Route path="*" element={<Beranda />} />
        </Routes>
      </main>
      <AppFooter />
    </BrowserRouter>
  )
}

export default App
