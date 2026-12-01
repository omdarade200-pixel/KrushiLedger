
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import SalesManagement from './pages/SalesManagement'
import AppLayout from './layouts/AppLayout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import CropManagement from './pages/CropManagement'
import ExpenseManagement from './pages/ExpenseManagement'
import HarvestManagement from './pages/HarvestManagement'
import FarmManagement from './pages/FarmManagement'
import DairyManagement from './pages/DairyManagement'
import AnimalHealthcare from './pages/AnimalHealthcare'
import NewsUpdates from './pages/NewsUpdates'
import MarketPrices from './pages/MarketPrices'

import { useAuth } from './context/AuthContext'

function ProtectedApp() {
  const { isAuthenticated } = useAuth()

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/crops" element={<CropManagement />} />
        <Route path="/expenses" element={<ExpenseManagement />} />
        <Route path="/harvest" element={<HarvestManagement />} />
        <Route path="/farms" element={<FarmManagement />} />
        <Route path="/dairy" element={<DairyManagement />} />
        <Route path="/animals" element={<AnimalHealthcare />} />
        <Route path="/news" element={<NewsUpdates />} />
        <Route path="/markets" element={<MarketPrices />} />
        <Route path="/sales" element={<SalesManagement />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/*" element={<ProtectedApp />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
