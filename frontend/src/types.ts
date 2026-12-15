export interface Compra {
  id: number;
  no_registro: string;
  division: string;
  contrato: string;
  proveedor: string;
  producto: string; // <-- Cambiado de 'descripcion' a 'producto'
  cantidad: number;
  precio: number;
  incoterm: string;
  unidad_medida: string;
  fecha_comite: string | null; // Lo añadimos por si lo necesitas luego
  moneda: string;
  fabricante: string;
}


export interface ContratoResponse {
  contrato: {
    id: number;
    codigo_contrato: string;
  };
  compras: Compra[];
}

export interface PaginatedCompraResponse {
  items: Compra[];
  total: number;
  page: number;
  limit: number;
}

export interface Usuario {
  id: number;
  email: string;
  role: 'admin' | 'viewer';
  is_active: boolean;
}