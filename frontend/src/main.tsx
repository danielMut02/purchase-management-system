import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import App from './App'
import DataTable from './DataTable'
import ContratoSearch from './ContratoSearch'
import UploadExcel from './UploadExcel'
import ProductoSearch from './ProductoSearch'
import Dashboard from './Dashboard'
import Login from './Login'
import Register from './Register'
import Usuarios from './Usuarios'
import { AuthProvider } from './AuthContext'
import './index.css'

const Catalogos = () => <div className="p-4 bg-white rounded shadow"><h2 className="text-xl font-bold">Gestión de Catálogos</h2><p className="text-gray-500 mt-2">En Construcción</p></div>;

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* RUTA PÚBLICA DE LOGIN */}
          <Route path="/login" element={<Login />} />
          {/* RUTA PÚBLICA DE REGISTER */}
          <Route path="/register" element={<Register />} />

          {/* RUTAS PROTEGIDAS DENTRO DEL LAYOUT */}
          <Route path="/" element={<App />}>
            <Route index element={<Dashboard />} />
            <Route path="compras" element={<DataTable />} />
            <Route path="contratos" element={<ContratoSearch />} />
            <Route path="catalogos" element={<Catalogos />} />
            <Route path="upload" element={<UploadExcel />} />
            <Route path="productos" element={<ProductoSearch />} />
            <Route path="usuarios" element={<Usuarios />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
)