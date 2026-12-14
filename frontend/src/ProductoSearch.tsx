import React, { useState } from 'react';
import { Compra } from './types';
import { apiFetch } from './api';

const ProductoSearch: React.FC = () => {
  const [query, setQuery] = useState<string>('');
  const [resultados, setResultados] = useState<Compra[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [buscado, setBuscado] = useState<boolean>(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || loading) return;

    setLoading(true);
    setBuscado(true);
    setResultados([]);

    try {
      const response = await apiFetch(`/api/productos/buscar?q=${encodeURIComponent(query)}`);
      
      if (response.ok) {
        const data: Compra[] = await response.json();
        setResultados(data);
      } else {
        alert('Error al buscar productos');
      }
    } catch (error) {
      console.error(error);
      alert('Error de red al buscar productos');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto mt-10 space-y-6">
      {/* Formulario de búsqueda */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Buscar Producto o Número de Parte</h2>
        <form onSubmit={handleSearch} className="flex gap-4">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ej. CPU Intel i3 o VR-1000X10"
            className="flex-1 px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
          <button 
            type="submit" 
            disabled={loading}
            className="bg-copextel-red text-white font-medium px-6 py-2 rounded-md hover:bg-copextel-red-hover transition-colors"
          >
            {loading ? 'Buscando...' : 'Buscar'}
          </button>
        </form>
      </div>

      {/* Resultados */}
      {buscado && !loading && (
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h3 className="text-lg font-semibold text-gray-800 mb-4 border-b pb-2">
            Resultados para: <span className="text-blue-600">"{query}"</span>
          </h3>
          
          {resultados.length === 0 ? (
            <p className="text-gray-500 italic">No se encontraron compras para este producto.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">No. Reg</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Producto</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Proveedor</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Cant.</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">UM.</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Precio</th>
                    <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">Fecha Comité</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {resultados.map((compra) => (
                    <tr key={compra.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">{compra.no_registro}</td>
                      <td className="px-4 py-4 text-sm text-gray-600 max-w-xs truncate" title={compra.producto}>
                        {compra.producto}
                      </td>
                      <td className="px-4 py-4 text-sm text-gray-600 max-w-[150px] truncate" title={compra.proveedor}>
                        {compra.proveedor}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-600 text-right">
                        {Number(compra.cantidad).toFixed(2)}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-600 text-right">
                        {compra.unidad_medida}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm font-medium text-gray-900 text-right">
                        {Number(compra.precio).toFixed(2)} {compra.moneda}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-600 text-center">
                        {compra.fecha_comite ? new Date(compra.fecha_comite).toLocaleDateString('es-ES') : 'N/A'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ProductoSearch;