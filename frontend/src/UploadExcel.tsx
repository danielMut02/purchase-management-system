import React, { useState, useRef } from 'react';
import { apiFetch } from './api';
import { useAuth } from './AuthContext';
import { Navigate } from 'react-router-dom';

const UploadExcel: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'exito' | 'error', texto: string } | null>(null);
  const { isAdmin } = useAuth();
  
  // Usamos un ref para poder limpiar el input si es necesario
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isAdmin) {
  return <Navigate to="/compras" replace />;
}

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setMensaje(null); // Limpiar mensajes anteriores
    const selectedFile = event.target.files?.[0];
    
    if (selectedFile) {
      // Validación más robusta por extensión
      if (selectedFile.name.endsWith('.xlsx') || selectedFile.name.endsWith('.xls')) {
        setFile(selectedFile);
      } else {
        setFile(null);
        setMensaje({ tipo: 'error', texto: 'Por favor, selecciona un archivo Excel válido (.xlsx o .xls)' });
        if (fileInputRef.current) fileInputRef.current.value = ''; // Limpiar input
      }
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setMensaje({ tipo: 'error', texto: 'Primero debes seleccionar un archivo.' });
      return;
    }

    if (loading) return;
    setLoading(true);
    setMensaje(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await apiFetch('/api/upload-excel', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        setMensaje({ tipo: 'exito', texto: '¡Archivo procesado e insertado en la base de datos con éxito!' });
        setFile(null);
        if (fileInputRef.current) fileInputRef.current.value = ''; // Limpiar input visualmente
      } else {
        const errorData = await response.json();
        // Mostramos el error real que devuelve FastAPI
        setMensaje({ tipo: 'error', texto: `Error del servidor: ${errorData.detail || 'Fallo al procesar el archivo'}` });
      }
    } catch (error) {
      console.error(error);
      setMensaje({ tipo: 'error', texto: 'Error de red. Verifique que el backend esté en ejecución.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white p-8 rounded-lg shadow-md mt-10">
      <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">Importar Datos desde Excel</h2>
      
      <div className="flex flex-col items-center justify-center w-full">
        <label 
          htmlFor="dropzone-file" 
          className="flex flex-col items-center justify-center w-full h-64 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors"
        >
          <div className="flex flex-col items-center justify-center pt-5 pb-6">
            <svg className="w-10 h-10 mb-3 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"></path></svg>
            <p className="mb-2 text-sm text-gray-500"><span className="font-semibold">Haz clic para subir</span> o arrastra y suelta</p>
            <p className="text-xs text-gray-500">Archivos XLSX o XLS</p>
          </div>
          <input 
            id="dropzone-file" 
            type="file" 
            className="hidden" 
            accept=".xlsx, .xls" 
            onChange={handleFileChange}
            ref={fileInputRef}
          />
        </label>
        
        {/* Mostrar el nombre del archivo seleccionado */}
        {file && (
          <div className="mt-4 p-3 bg-blue-50 text-blue-700 rounded-md w-full text-center border border-blue-200">
            Archivo seleccionado: <span className="font-semibold">{file.name}</span>
          </div>
        )}

        {/* Mensajes de Éxito o Error */}
        {mensaje && (
          <div className={`mt-4 p-3 rounded-md w-full text-center border ${
            mensaje.tipo === 'exito' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'
          }`}>
            {mensaje.texto}
          </div>
        )}
      </div>

      <div className="mt-6 flex justify-center">
        <button 
          onClick={handleUpload} 
          disabled={!file || loading}
          className="w-full md:w-auto bg-copextel-red text-white font-medium px-8 py-3 rounded-md hover:bg-copextel-red-hover focus:outline-none focus:ring-2 focus:ring-copextel-red disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {loading ? 'Procesando datos...' : 'Iniciar Importación'}
        </button>
      </div>
    </div>
  );
};

export default UploadExcel;