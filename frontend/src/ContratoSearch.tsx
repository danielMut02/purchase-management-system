import React, { useState } from 'react';
import { ContratoResponse } from './types';
import { apiFetch } from './api'

const ContratoSearch: React.FC = () => {
  const [codigo, setCodigo] = useState<string>('');
  const [resultado, setResultado] = useState<ContratoResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault(); // Evita que la página se recargue si se presiona Enter
    if (!codigo.trim() || loading) return;

    setLoading(true);
    setResultado(null); // Limpiamos búsquedas anteriores

    try {
      const codigoLimpio = encodeURIComponent(codigo.trim()); 
      const response = await apiFetch(`/api/contratos/${codigoLimpio}`);
      
      if (response.ok) {
        const data: ContratoResponse = await response.json();
        setResultado(data);
      } else {
        alert('Contrato no encontrado en la base de datos');
      }
    } catch (error) {
      console.error(error);
      alert('Error de red al buscar el contrato');
    } finally {
      setLoading(false);
    }
  };

  // Evitar que la página se rompa si la estructura no es la esperada
  if (resultado && !resultado.contrato) {
    return <div className="text-red-500">Error: Formato de respuesta del servidor incorrecto.</div>;
  }

  return (
    <div className="max-w-4xl mx-auto mt-10 space-y-6">
      {/* Formulario de búsqueda */}
      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-bold text-gray-800 mb-4">Buscar Contrato</h2>
        <form onSubmit={handleSearch} className="flex gap-4">
          <input
            type="text"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="Ej. 12726-302133 Sup1"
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
      {resultado && (
        <div className="bg-white p-6 rounded-lg shadow-md">
          {/* CORREGIDO: Acceso anidado a contrato */}
          <h3 className="text-lg font-semibold text-gray-800 mb-4 border-b pb-2">
            Compras del Contrato: <span className="text-blue-600">{resultado.contrato.codigo_contrato}</span>
          </h3>
          
          {resultado.compras.length === 0 ? (
            <p className="text-gray-500 italic">Este contrato no tiene compras registradas.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">No. Registro</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Producto</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Cantidad</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">UM.</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Precio</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {resultado.compras.map((compra) => (
                    <tr key={compra.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{compra.no_registro}</td>
                      <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate" title={compra.producto}>
                        {compra.producto}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 text-right">
                        {Number(compra.cantidad).toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 text-right">
                        {compra.unidad_medida}
                      </td>
                      {/* CORREGIDO: Usamos compra.precio en lugar de compra.precio_unitario */}
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 text-right">
                        {Number(compra.precio).toFixed(2)} {compra.moneda}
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

export default ContratoSearch;