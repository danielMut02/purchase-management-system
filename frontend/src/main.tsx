import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import App from './App'
import Dashboard from './Dashboard'
import DataTable from './DataTable'
import ContratoSearch from './ContratoSearch'
import UploadExcel from './UploadExcel'
import ProductoSearch from './ProductoSearch'
import './index.css'

// Componente temporal para Catálogos
const Catalogos = () => <div className="p-4 bg-white rounded shadow"><h2 className="text-xl font-bold">Gestión de Catálogos</h2><p className="text-gray-500 mt-2">Próximamente: CRUD de Proveedores y Fabricantes.</p></div>;

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        {/* App es el Layout principal. Todas estas rutas se cargarán en el <Outlet /> de App */}
        <Route path="/" element={<App />}>
          <Route index element={<Dashboard />} />
          <Route path="compras" element={<DataTable />} />
          <Route path="contratos" element={<ContratoSearch />} />
          <Route path="catalogos" element={<Catalogos />} />
          {/* Ruta para el componente de subir Excel */}
          <Route path="upload" element={<UploadExcel />} />
          <Route path="productos" element={<ProductoSearch />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </React.StrictMode>,
)