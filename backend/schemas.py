from pydantic import BaseModel, ConfigDict
from typing import Optional, List
from decimal import Decimal
from datetime import date

# 1. Schema para la tabla principal (DataTable)
class RegistroCompraSchema(BaseModel):
    id: int
    no_registro: str
    cantidad: Decimal
    precio: Decimal
    fecha_comite: Optional[date] = None
    
    # Nombres extraídos de las relaciones
    division: str
    contrato: str
    producto: str
    proveedor: str
    incoterm: str
    moneda: str
    unidad_medida: str
    fabricante: str

    @classmethod
    def from_orm(cls, obj):
        return cls(
            id=obj.id,
            no_registro=obj.no_registro,
            cantidad=obj.cantidad,
            precio=obj.precio,
            fecha_comite=obj.fecha_comite,
            division=obj.division.nombre if obj.division else "N/A",
            contrato=obj.contrato.codigo_contrato if obj.contrato else "N/A",
            producto=obj.producto.descripcion if obj.producto else "N/A",
            proveedor=obj.proveedor.nombre if obj.proveedor else "N/A"
        )

    model_config = ConfigDict(from_attributes=True)


# 2. Schema para los Catálogos (Aunque no lo usemos como response_model, hay que definirlo por el import)
class CatalogoItem(BaseModel):
    id: int
    nombre: str


# 3. Schemas para la gestión de Contratos
class ContratoBase(BaseModel):
    codigo_contrato: str

class ContratoCreate(ContratoBase):
    pass

class ContratoResponse(ContratoBase):
    id: int
    model_config = ConfigDict(from_attributes=True)

# 4. Schema para Registrar Nueva Compra
class RegistroCompraCreate(BaseModel):
    no_registro: str
    division: str
    contrato: str
    fabricante: str
    num_parte: str
    descripcion: str
    cantidad: Decimal
    unidad_medida: str
    precio: Decimal
    moneda: str
    incoterm: str
    proveedor: str
    fecha_comite: date

class ItemCompraCreate(BaseModel):
    descripcion: str
    num_parte: str
    cantidad: Decimal
    unidad_medida: str
    precio: Decimal
    moneda: str
    incoterm: str
    fabricante: str

class CompraMultipleCreate(BaseModel):
    no_registro_base: str
    fecha_comite: date
    division: str
    contrato: str
    proveedor: str
    items: List[ItemCompraCreate]

class PaginatedRegistroSchema(BaseModel):
    items: List[RegistroCompraSchema]
    total: int
    page: int
    limit: int

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    email: str

class UsuarioCreate(BaseModel):
    email: str
    password: str
    role: str = "viewer"

class UsuarioResponse(BaseModel):
    id: int
    email: str
    role: str
    is_active: bool
    model_config = ConfigDict(from_attributes=True)

class UsuarioRegister(BaseModel):
    email: str
    password: str

class UsuarioUpdate(BaseModel):
    role: Optional[str] = None # "admin" o "viewer"
    is_active: Optional[bool] = None