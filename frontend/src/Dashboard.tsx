import React, { useEffect, useState } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line
} from 'recharts';
import { useNavigate } from 'react-router-dom';
import {apiFetch} from './api'

// --- TIPOS ---
interface DashboardData {
  kpis: {
    total_compras: number;
    total_proveedores: number;
    total_contratos: number;
    gasto_moneda: { moneda: string, total: number }[];
  };
  gasto_division: { name: string, value: number }[];
  top_proveedores: { name: string, value: number }[];
  gasto_anual: { anio: string, total: number }[];
  ultimas_compras: any[];
}

// Función para formatear monedas de forma segura
const formatCurrency = (value: number, currencyCode: string) => {
  try {
    if (/^[A-Z]{3}$/.test(currencyCode)) {
      return value.toLocaleString('es-ES', { style: 'currency', currency: currencyCode });
    }
  } catch (e) {}
  return `${value.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currencyCode}`;
};

// Función para abreviar números grandes (e.g: 1500000 -> 1.5 M)
const formatCompact = (value: number) => {
  if (value >= 1000000) {
    return `€${(value / 1000000).toFixed(1)}M`;
  }
  if (value >= 1000) {
    return `€${(value / 1000).toFixed(0)}k`;
  }
  return `€${value.toFixed(0)}`;
}

// Paleta de colores ampliada (Copextel + colores distintivos)
const COLORS = [
  '#D50000', // Rojo Copextel
  '#374151', // Gris Oscuro
  '#3B82F6', // Azul
  '#10B981', // Verde
  '#F59E0B', // Ámbar
  '#8B5CF6', // Morado
  '#EC4899', // Rosa
  '#06B6D4', // Cian
  '#84CC16', // Lima
  '#F97316', // Naranja
  '#6366F1', // Índigo
  '#14B8A6', // Turquesa
  '#F43F5E', // Carmesí
  '#64748B'  // Gris azulado
];

const Dashboard: React.FC = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [showAllDivisions, setShowAllDivisions] = useState<boolean>(false); // Nuevo estado
  const navigate = useNavigate();

  useEffect(() => {
    apiFetch('/api/dashboard')
      .then(res => res.json())
      .then(data => {
        setData(data);
        setLoading(false);
      })
      .catch(err => {
        console.error("Error cargando dashboard", err);
        setLoading(false);
      });
  }, []);

  if (loading) return <div className="p-12 text-center text-gray-500 font-medium text-lg">Cargando estadísticas del sistema...</div>;
  if (!data) return <div className="p-12 text-center text-red-500 font-medium">Error al cargar los datos. Verifique la conexión con el servidor.</div>;

  // --- LÓGICA PARA EL TOP 3 vs TODAS LAS DIVISIONES ---
  // 1. Ordenamos las divisiones de mayor a menor gasto
  const sortedDivisions = [...data.gasto_division].sort((a, b) => b.value - a.value);
  // 2. Si showAllDivisions es true, mostramos todas. Si no, cortamos las 3 primeras.
  const displayedDivisions = showAllDivisions ? sortedDivisions : sortedDivisions.slice(0, 3);

  return (
    <div className="space-y-6 pb-10">
      <div className="flex justify-between items-end">
        <h1 className="text-3xl font-bold text-gray-800">Resumen General</h1>
        <p className="text-sm text-gray-500">Datos actualizados en tiempo real</p>
      </div>

      {/* --- FILA 1: TARJETAS KPI --- */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {data.kpis.gasto_moneda.map((item, idx) => (
          <div key={idx} className="bg-white p-5 rounded-lg shadow-sm border border-gray-100 border-l-4 border-l-copextel-red">
            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Gasto Total ({item.moneda})</p>
            {/* Usamos formatCompactNumber y ponemos el valor exacto en el title */}
            <p className="text-2xl font-bold text-gray-800 mt-2" title={formatCurrency(item.total, item.moneda)}>
              {formatCompact(item.total)}
            </p>
          </div>
        ))}
        
        <div className="bg-white p-5 rounded-lg shadow-sm border border-gray-100 border-l-4 border-l-copextel-dark">
          <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Proveedores / Contratos</p>
          <p className="text-2xl font-bold text-gray-800 mt-2">
            {data.kpis.total_proveedores} <span className="text-sm text-gray-400 font-normal">/ {data.kpis.total_contratos}</span>
          </p>
        </div>
      </div>

      {/* --- FILA 2: GRÁFICOS PRINCIPALES --- */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Gasto por División (Donut) */}
        <div className="bg-white p-5 rounded-lg shadow-sm border border-gray-200">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold text-gray-700">Gasto por División</h2>
            {/* BOTÓN PARA MOSTRAR TODAS O TOP 3 */}
            <button 
              onClick={() => setShowAllDivisions(!showAllDivisions)}
              className="text-sm text-copextel-red hover:text-copextel-red-hover font-medium transition-colors"
            >
              {showAllDivisions ? 'Ver Top 3' : 'Ver Todas'}
            </button>
          </div>
          
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie 
                  data={displayedDivisions} // <-- Usamos los datos filtrados aquí
                  cx="50%" cy="50%" 
                  innerRadius={60} outerRadius={90} 
                  paddingAngle={5} 
                  dataKey="value" nameKey="name"
                >
                  {displayedDivisions.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip formatter={(value: number) => value.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })} />
                <Legend verticalAlign="bottom" height={36}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top 5 Proveedores (Barras Horizontales) */}
        <div className="bg-white p-5 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-lg font-bold text-gray-700 mb-4">Top 5 Proveedores (Gasto)</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.top_proveedores} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tickFormatter={formatCompact} />
                <YAxis dataKey="name" type="category" width={120} tick={{fontSize: 12}} />
                <RechartsTooltip formatter={(value: number) => value.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })} />
                {/* CAMBIADO A ROJO COPEXTEL */}
                <Bar dataKey="value" fill="#D50000" radius={[0, 4, 4, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* --- FILA 3: TENDENCIA Y ÚLTIMAS COMPRAS --- */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Evolución por Año (Línea) */}
        <div className="bg-white p-5 rounded-lg shadow-sm border border-gray-200 lg:col-span-2">
          <h2 className="text-lg font-bold text-gray-700 mb-4">Evolución de Gasto Anual</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.gasto_anual} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="anio" />
                <YAxis tickFormatter={formatCompact} />
                <RechartsTooltip formatter={(value: number) => value.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })} />
                {/* CAMBIADO A ROJO COPEXTEL */}
                <Line type="monotone" dataKey="total" stroke="#D50000" strokeWidth={3} dot={{r: 4}} activeDot={{r: 8}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Últimas compras (Mini Tabla) */}
        <div className="bg-white p-5 rounded-lg shadow-sm border border-gray-200 flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold text-gray-700">Últimas Compras</h2>
            <button onClick={() => navigate('/compras')} className="text-sm text-copextel-red hover:text-copextel-red-hover font-medium">Ver todas</button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <ul className="space-y-3">
              {data.ultimas_compras.map((compra) => (
                <li key={compra.id} className="text-sm border-b border-gray-100 pb-2">
                  <div className="flex justify-between font-medium text-gray-800">
                    <span className="truncate pr-2 max-w-[60%]">{compra.proveedor}</span>
                    <span>{compra.precio.toFixed(2)} {compra.moneda}</span>
                  </div>
                  <div className="text-gray-500 text-xs truncate mt-1">{compra.producto}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;