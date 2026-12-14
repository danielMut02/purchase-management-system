import React, { useEffect, useState } from 'react';
import { Compra, PaginatedCompraResponse } from './types';
import NuevaCompraForm from './NuevaCompraForm';
import { apiFetch } from './api';
import { useAuth } from './AuthContext';

const DataTable: React.FC = () => {
  const [datos, setDatos] = useState<Compra[]>([]);
  const [cargando, setCargando] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  
  // Estados para paginacion
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(50);
  const [totalRecords, setTotalRecords] = useState<number>(0);

  // Estados para los filtros
  const [anios, setAnios] = useState<number[]>([]);
  const [divisiones, setDivisiones] = useState<string[]>([]);
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [selectedDivision, setSelectedDivision] = useState<string>('');

  // Estados para el Modal
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  const { isAdmin } = useAuth();

  // 1. Cargar las opciones de los filtros al iniciar
  useEffect(() => {
    apiFetch('/api/catalogos')
      .then(res => res.json())
      .then(data => {
        setAnios(data.anios || []);
        const divisionesLimpias = (data.divisiones || []).filter((d: string) => 
          d && d.trim() !== '' && d.toLowerCase() !== 'nan'
        );
        setDivisiones(divisionesLimpias);
      })
      .catch(err => console.error("Error cargando catálogos", err));
  }, []);

  // 2. Cargar datos cada vez que cambie un filtro o se cree una compra nueva
  useEffect(() => {
    const fetchData = async () => {
      setCargando(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          page: page.toString(),
          limit: limit.toString(),
        });

        if (selectedYear) params.append('year', selectedYear);
        if (selectedDivision) params.append('division', selectedDivision);

        const response = await apiFetch(`/api/compras?${params.toString()}`);
        if (!response.ok) throw new Error('Error en la respuesta del servidor');
        
        const data: PaginatedCompraResponse = await response.json();
        setDatos(data.items);
        setTotalRecords(data.total);
      } catch (err) {
        setError('No se pudieron cargar los datos. Verifique su conexión.');
        console.error(err);
      } finally {
        setCargando(false);
      }
    };

    fetchData();
  }, [page, limit, selectedYear, selectedDivision, refreshTrigger]);

  // Volver a page 1 cuando cambien los filtros o se introduzca una nueva compra
  const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedYear(e.target.value);
    setPage(1);
  };

  const handleDivisionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedDivision(e.target.value);
    setPage(1);
  };

  const handleCompraCreada = () => {
    setIsModalOpen(false); 
    setPage(1); // Al crear una compra nueva, volvemos a la primera página
    setRefreshTrigger(prev => prev + 1); 
  };

  const totalPages = Math.ceil(totalRecords / limit) || 1;
  const startRecord = totalRecords === 0 ? 0 : (page - 1) * limit + 1;
  const endRecord = Math.min(page * limit, totalRecords);

  return (
    <div className="space-y-4 relative">
      {/* --- BARRA DE FILTROS Y BOTÓN --- */}
      <div className="bg-white p-4 rounded-lg shadow-sm flex flex-wrap gap-4 items-center justify-between border border-gray-200">
        <div className="flex gap-4 items-center flex-wrap">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Año:</label>
            <select 
              value={selectedYear} 
              onChange={handleYearChange}
              className="border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:ring-copextel-red focus:border-copextel-red outline-none cursor-pointer"
            >
              <option value="">Todos los años</option>
              {anios.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">División:</label>
            <select 
              value={selectedDivision} 
              onChange={handleDivisionChange}
              className="border border-gray-300 rounded-md px-3 py-1.5 text-sm focus:ring-copextel-red focus:border-copextel-red outline-none cursor-pointer"
            >
              <option value="">Todas las divisiones</option>
              {divisiones.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>

          {(selectedYear || selectedDivision) && (
            <button 
              onClick={() => { setSelectedYear(''); setSelectedDivision(''); setPage(1); }}
              className="text-sm text-copextel-red hover:text-copextel-red-hover font-medium transition-colors flex items-center gap-1"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
              Limpiar Filtros
            </button>
          )}
        </div>

        {isAdmin && (
          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-copextel-red text-white font-medium px-4 py-2 rounded-md hover:bg-copextel-red-hover transition-colors shadow-sm flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path>
            </svg>
            Nueva Compra
          </button>
        )}
      </div>

      {/* --- ÁREA DE DATOS / TABLA --- */}
      {cargando ? (
        <div className="p-8 text-center text-gray-600 bg-white rounded-lg shadow-sm border border-gray-200">
          Cargando datos...
        </div>
      ) : error ? (
        <div className="p-4 bg-red-100 text-red-700 rounded-md border border-red-300">{error}</div>
      ) : datos.length === 0 ? (
        <div className="p-8 text-center text-yellow-700 bg-yellow-50 rounded-lg shadow-sm border border-yellow-300">
          No hay registros que coincidan con los filtros seleccionados.
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md overflow-hidden border border-gray-200">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">No.</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">División</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contrato</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Fabricante</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-32">Proveedor</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Producto</th>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Cant.</th>
                  <th scope="col" className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-20">UM.</th>
                  <th scope="col" className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Precio</th>
                  <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Incoterm</th>
                  <th scope="col" className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Fecha Comité</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {datos.map((compra) => (
                  <tr key={compra.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{compra.no_registro}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{compra.division}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 max-w-[200px] truncate" title={compra.contrato}>{compra.contrato}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 max-w-[200px] truncate" title={compra.fabricante}>{compra.fabricante}</td>
                    <td className="px-6 py-4 text-sm text-gray-600 max-w-[150px] truncate" title={compra.proveedor}>{compra.proveedor}</td>
                    <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate" title={compra.producto}>{compra.producto}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 text-right">
                      {Number(compra.cantidad).toFixed(2)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 text-center max-w-[64px] font-semibold" title={compra.unidad_medida}>
                      {compra.unidad_medida}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 text-right">
                      {Number(compra.precio).toFixed(2)} {compra.moneda}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 text-center max-w-[75px]">
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-copextel-red">
                        {compra.incoterm}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 text-center">
                      {compra.fecha_comite ? new Date(compra.fecha_comite).toLocaleDateString('es-ES') : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* --- CONTROLES DE PAGINACIÓN --- */}
          <div className="bg-gray-50 px-6 py-3 border-t border-gray-200 flex flex-wrap items-center justify-between gap-4">
            <div className="text-sm text-gray-600">
              Mostrando <span className="font-semibold text-gray-800">{startRecord}</span> a{' '}
              <span className="font-semibold text-gray-800">{endRecord}</span> de{' '}
              <span className="font-semibold text-gray-800">{totalRecords.toLocaleString('es-ES')}</span> registros
            </div>

            <div className="flex items-center gap-4">
              {/* Selector de tamaño de página */}
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <span>Filas:</span>
                <select
                  value={limit}
                  onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
                  className="border border-gray-300 rounded px-2 py-1 text-sm bg-white outline-none"
                >
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>

              {/* Botones Anterior / Siguiente */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 rounded border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Anterior
                </button>
                <span className="text-sm text-gray-700 font-medium">
                  Página {page} de {totalPages}
                </span>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="px-3 py-1.5 rounded border border-gray-300 bg-white text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Siguiente
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* --- VENTANA MODAL --- */}
      {isAdmin && isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
            <NuevaCompraForm 
              onClose={() => setIsModalOpen(false)} 
              onSuccess={handleCompraCreada} 
            />
          </div>
        )}
    </div>
  );
};

export default DataTable;