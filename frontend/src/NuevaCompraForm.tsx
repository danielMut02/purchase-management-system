import React, { useState } from 'react';

interface NuevaCompraFormProps {
  onClose: () => void;
  onSuccess: () => void;
}

const itemVacio = {
  descripcion: '', num_parte: '', cantidad: '', unidad_medida: 'UNO', 
  precio: '', moneda: 'EUR', incoterm: 'EXW', fabricante: ''
};

const NuevaCompraForm: React.FC<NuevaCompraFormProps> = ({ onClose, onSuccess }) => {
  // Cabecera
  const [header, setHeader] = useState({
    no_registro_base: '',
    fecha_comite: new Date().toISOString().split('T')[0],
    division: '',
    contrato: '',
    proveedor: ''
  });

  // Líneas de Productos
  const [items, setItems] = useState([{ ...itemVacio }]);

  const [loading, setLoading] = useState<boolean>(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'exito' | 'error', texto: string } | null>(null);

  // Manejar cambios en la cabecera
  const handleHeaderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setHeader({ ...header, [e.target.name]: e.target.value });
  };

  // Manejar cambios en los items
  const handleItemChange = (index: number, e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [e.target.name]: e.target.value };
    setItems(newItems);
  };

  const addItem = () => setItems([...items, { ...itemVacio }]);
  const removeItem = (index: number) => {
    if (items.length > 1) setItems(items.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMensaje(null);

    // Convertir strings numéricos a números
    const payload = {
      ...header,
      items: items.map(item => ({
        ...item,
        cantidad: parseFloat(item.cantidad) || 0,
        precio: parseFloat(item.precio) || 0,
      }))
    };

    try {
      const response = await fetch('http://localhost:8000/api/compras/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.ok) {
        onSuccess();
      } else {
        const errorData = await response.json();
        setMensaje({ tipo: 'error', texto: errorData.detail || 'Error al guardar.' });
      }
    } catch (error) {
      setMensaje({ tipo: 'error', texto: 'Error de conexión.' });
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full px-2 py-1.5 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 text-sm";
  const labelClass = "block text-xs font-medium text-gray-700 mb-1";

  return (
    <div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-6xl max-h-[95vh] overflow-y-auto relative">
      <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
      </button>

      <h2 className="text-2xl font-bold text-gray-800 mb-6 border-b pb-2">Introducir Compra con Múltiples Productos</h2>
      
      <form onSubmit={handleSubmit}>
        {/* --- CABECERA --- */}
        <div className="bg-gray-50 p-4 rounded-md mb-6 grid grid-cols-1 md:grid-cols-5 gap-4 border border-gray-200">
          <div><label className={labelClass}>No. Registro Base</label><input type="text" name="no_registro_base" value={header.no_registro_base} onChange={handleHeaderChange} className={inputClass} placeholder="Ej. 9999" required /></div>
          <div><label className={labelClass}>Fecha Comité</label><input type="date" name="fecha_comite" value={header.fecha_comite} onChange={handleHeaderChange} className={inputClass} required /></div>
          <div><label className={labelClass}>División</label><input type="text" name="division" value={header.division} onChange={handleHeaderChange} className={inputClass} placeholder="Ej. MPC" required /></div>
          <div><label className={labelClass}>Contrato</label><input type="text" name="contrato" value={header.contrato} onChange={handleHeaderChange} className={inputClass} placeholder="Ej. CTR-001" required /></div>
          <div><label className={labelClass}>Proveedor</label><input type="text" name="proveedor" value={header.proveedor} onChange={handleHeaderChange} className={inputClass} placeholder="Ej. Vimesa" required /></div>
        </div>

        {/* --- TABLA DE ITEMS --- */}
        <div className="mb-4 flex justify-between items-center">
          <h3 className="text-lg font-semibold text-gray-700">Productos a añadir</h3>
          <button type="button" onClick={addItem} className="bg-gray-200 text-gray-700 px-3 py-1 rounded text-sm hover:bg-gray-300 font-medium">
            + Añadir otra fila
          </button>
        </div>

        <div className="overflow-x-auto mb-6">
          <table className="min-w-full divide-y divide-gray-200 border border-gray-200">
            <thead className="bg-gray-100">
              <tr>
                <th className="px-2 py-2 text-xs text-gray-500">Fabricante</th>
                <th className="px-2 py-2 text-xs text-gray-500"># Parte</th>
                <th className="px-2 py-2 text-xs text-gray-500">Descripción</th>
                <th className="px-2 py-2 text-xs text-gray-500">Cant.</th>
                <th className="px-2 py-2 text-xs text-gray-500">UM</th>
                <th className="px-2 py-2 text-xs text-gray-500">Precio</th>
                <th className="px-2 py-2 text-xs text-gray-500">Moneda</th>
                <th className="px-2 py-2 text-xs text-gray-500">Incoterm</th>
                <th className="px-2 py-2 text-xs text-gray-500">Acción</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {items.map((item, index) => (
                <tr key={index}>
                  <td className="p-2"><input type="text" name="fabricante" value={item.fabricante} onChange={(e) => handleItemChange(index, e)} className={inputClass} required /></td>
                  <td className="p-2"><input type="text" name="num_parte" value={item.num_parte} onChange={(e) => handleItemChange(index, e)} className={inputClass} required /></td>
                  <td className="p-2"><input type="text" name="descripcion" value={item.descripcion} onChange={(e) => handleItemChange(index, e)} className={inputClass} required /></td>
                  <td className="p-2"><input type="number" step="0.01" name="cantidad" value={item.cantidad} onChange={(e) => handleItemChange(index, e)} className={inputClass} required /></td>
                  <td className="p-2"><input type="text" name="unidad_medida" value={item.unidad_medida} onChange={(e) => handleItemChange(index, e)} className={inputClass} required /></td>
                  <td className="p-2"><input type="number" step="0.01" name="precio" value={item.precio} onChange={(e) => handleItemChange(index, e)} className={inputClass} required /></td>
                  <td className="p-2">
                    <select name="moneda" value={item.moneda} onChange={(e) => handleItemChange(index, e)} className={inputClass}>
                      <option value="EUR">EUR</option><option value="USD">USD</option>
                    </select>
                  </td>
                  <td className="p-2">
                    <select name="incoterm" value={item.incoterm} onChange={(e) => handleItemChange(index, e)} className={inputClass}>
                      <option value="EXW">EXW</option><option value="FOB">FOB</option><option value="CIF">CIF</option><option value="DDP">DDP</option>
                    </select>
                  </td>
                  <td className="p-2 text-center">
                    <button type="button" onClick={() => removeItem(index)} disabled={items.length === 1} className="text-red-500 hover:text-red-700 disabled:opacity-30">
                      <svg className="w-5 h-5 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex gap-4">
          <button type="button" onClick={onClose} className="w-1/3 bg-gray-200 text-gray-800 font-medium py-2 rounded-md hover:bg-gray-300">Cancelar</button>
          <button type="submit" disabled={loading} className="w-2/3 bg-copextel-red text-white font-medium py-2 rounded-md hover:bg-copextel-red-hover disabled:opacity-50 transition-colors">
            {loading ? 'Guardando compra...' : 'Guardar Compra Completa'}
          </button>
        </div>

        {mensaje && <div className="mt-4 p-3 rounded-md text-sm border bg-red-50 text-red-700 border-red-200">{mensaje.texto}</div>}
      </form>
    </div>
  );
};

export default NuevaCompraForm;