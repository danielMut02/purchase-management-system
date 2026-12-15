import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { apiFetch, getFastApiErrorMessage } from './api';
import { useAuth } from './AuthContext';
import { Usuario } from './types';

const Usuarios: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);



  const cargarUsuarios = async () => {
    try {
      setLoading(true);
      const res = await apiFetch('/api/auth/users');
      if (!res.ok) throw new Error('No se pudo obtener la lista de usuarios');
      const data: Usuario[] = await res.json();
      setUsuarios(data);
    } catch (err: any) {
      setError(err.message || 'Error al cargar usuarios');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) cargarUsuarios();
  }, [isAdmin]);

  // Protección extra si un viewer escribe /usuarios en la URL
  if (!isAdmin) {
    return <Navigate to="/compras" replace />;
  }

  const handleRoleChange = async (id: number, newRole: 'admin' | 'viewer') => {
    setUpdatingId(id);
    try {
      const res = await apiFetch(`/api/auth/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ role: newRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(getFastApiErrorMessage(data, 'Error al cambiar rol'));
      }
      setUsuarios(prev => prev.map(u => (u.id === id ? data : u)));
    } catch (err: any) {
      alert(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleActive = async (u: Usuario) => {
  setUpdatingId(u.id);
  try {
    const res = await apiFetch(`/api/auth/users/${u.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active: !u.is_active }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(getFastApiErrorMessage(data, 'Error al actualizar estado'));
    }
    setUsuarios(prev => prev.map(item => (item.id === u.id ? data : item)));
  } catch (err: any) {
    alert(err.message);
  } finally {
    setUpdatingId(null);
  }
};

  const handleDelete = async (u: Usuario) => {
    if (!window.confirm(`¿Seguro que deseas eliminar al usuario ${u.email}?`)) return;
    setUpdatingId(u.id);
    try {
      const res = await apiFetch(`/api/auth/users/${u.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || 'Error al eliminar usuario');
      setUsuarios(prev => prev.filter(item => item.id !== u.id));
    } catch (err: any) {
      alert(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Gestión de Usuarios</h1>
          <p className="text-sm text-gray-500 mt-1">Administra roles y accesos al Portal de Compras</p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-100 text-red-700 rounded-md border border-red-300">{error}</div>
      )}

      {loading ? (
        <div className="p-8 text-center text-gray-600 bg-white rounded-lg shadow-sm">Cargando usuarios...</div>
      ) : (
        <div className="bg-white rounded-lg shadow-md overflow-hidden border border-gray-200">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Correo</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rol</th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Estado</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {usuarios.map((u) => {
                  const esMiCuenta = u.email === user?.email;
                  const ocupado = updatingId === u.id;
                  return (
                    <tr key={u.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm text-gray-500">#{u.id}</td>
                      <td className="px-6 py-4 text-sm font-medium text-gray-900">
                        {u.email} {esMiCuenta && <span className="text-xs text-copextel-red font-semibold">(Tú)</span>}
                      </td>
                      <td className="px-6 py-4">
                        <select
                          value={u.role}
                          disabled={esMiCuenta || ocupado}
                          onChange={(e) => handleRoleChange(u.id, e.target.value as 'admin' | 'viewer')}
                          className={`text-xs font-semibold rounded-md px-2.5 py-1 border outline-none cursor-pointer disabled:opacity-50 ${
                            u.role === 'admin'
                              ? 'bg-red-50 text-copextel-red border-red-200'
                              : 'bg-gray-100 text-gray-700 border-gray-300'
                          }`}
                        >
                          <option value="viewer">VIEWER (Solo lectura)</option>
                          <option value="admin">ADMIN (Escritura)</option>
                        </select>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`px-2.5 py-1 inline-flex text-xs font-semibold rounded-full ${
                          u.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-600'
                        }`}>
                          {u.is_active ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button
                          onClick={() => handleToggleActive(u)}
                          disabled={esMiCuenta || ocupado}
                          className="text-xs font-medium px-3 py-1.5 rounded border border-gray-300 hover:bg-gray-100 disabled:opacity-40 transition-colors"
                        >
                          {u.is_active ? 'Desactivar' : 'Activar'}
                        </button>
                        <button
                          onClick={() => handleDelete(u)}
                          disabled={esMiCuenta || ocupado}
                          className="text-xs font-medium px-3 py-1.5 rounded bg-red-50 text-red-700 hover:bg-red-100 border border-red-200 disabled:opacity-40 transition-colors"
                        >
                          Eliminar
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Usuarios;