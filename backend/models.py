from database import Base
from sqlalchemy import Column, Integer, String, ForeignKey, Numeric, Date, Boolean
from sqlalchemy.orm import relationship

class Proveedor(Base):
    __tablename__ = 'proveedor'
    id = Column(Integer, primary_key=True)
    nombre = Column(String, unique=True, nullable=False)
    # Relación inversa (opcional, pero útil)
    registros = relationship('RegistroCompra', back_populates='proveedor')

class Fabricante(Base):
    __tablename__ = 'fabricante'
    id = Column(Integer, primary_key=True)
    nombre = Column(String, unique=True, nullable=False)
    # CORREGIDO: La relación va aquí, no al final del archivo
    productos = relationship('Producto', back_populates='fabricante')

class Division(Base):
    __tablename__ = 'division'
    id = Column(Integer, primary_key=True)
    nombre = Column(String, unique=True, nullable=False)
    registros = relationship('RegistroCompra', back_populates='division')

class Contrato(Base):
    __tablename__ = 'contrato'
    id = Column(Integer, primary_key=True)
    codigo_contrato = Column(String, unique=True, nullable=False)
    registros_compras = relationship('RegistroCompra', back_populates='contrato')

class Moneda(Base):
    __tablename__ = 'moneda'
    id = Column(Integer, primary_key=True)
    codigo = Column(String, unique=True, nullable=False)
    registros = relationship('RegistroCompra', back_populates='moneda')

class Incoterm(Base):
    __tablename__ = 'incoterm'
    id = Column(Integer, primary_key=True)
    codigo = Column(String, unique=True, nullable=False)
    registros = relationship('RegistroCompra', back_populates='incoterm')

class UnidadMedida(Base):
    __tablename__ = 'unidad_medida'
    id = Column(Integer, primary_key=True)
    abreviatura = Column(String, unique=True, nullable=False)
    registros = relationship('RegistroCompra', back_populates='unidad_medida')

class Producto(Base):
    __tablename__ = 'producto'
    id = Column(Integer, primary_key=True)
    num_parte = Column(String, nullable=False)
    descripcion = Column(String)
    id_fabricante = Column(Integer, ForeignKey('fabricante.id'), nullable=False)
    
    fabricante = relationship('Fabricante', back_populates='productos')
    registros = relationship('RegistroCompra', back_populates='producto')

class RegistroCompra(Base):
    __tablename__ = 'registro_compra'
    id = Column(Integer, primary_key=True)
    row_id = Column(Integer, nullable=False)
    no_registro = Column(String, nullable=False)
    
    # Llaves foráneas
    id_division = Column(Integer, ForeignKey('division.id'), nullable=False)
    id_contrato = Column(Integer, ForeignKey('contrato.id'), nullable=False)
    id_producto = Column(Integer, ForeignKey('producto.id'), nullable=False)
    id_um = Column(Integer, ForeignKey('unidad_medida.id'), nullable=False)
    id_moneda = Column(Integer, ForeignKey('moneda.id'), nullable=False)
    id_incoterm = Column(Integer, ForeignKey('incoterm.id'), nullable=False)
    id_proveedor = Column(Integer, ForeignKey('proveedor.id'), nullable=False)
    
    # CORREGIDO: Usamos Numeric en lugar de Decimal a secas
    cantidad = Column(Numeric(10, 2), nullable=False)
    precio = Column(Numeric(12, 4), nullable=False)
    fecha_comite = Column(Date, nullable=True) # Lo puse en True por si algún Excel viene vacío
    
    # Relaciones (Para acceder a los nombres fácilmente desde el código)
    division = relationship('Division', back_populates='registros')
    contrato = relationship('Contrato', back_populates='registros_compras')
    producto = relationship('Producto', back_populates='registros')
    unidad_medida = relationship('UnidadMedida', back_populates='registros')
    moneda = relationship('Moneda', back_populates='registros')
    incoterm = relationship('Incoterm', back_populates='registros')
    proveedor = relationship('Proveedor', back_populates='registros')

class Usuario(Base):
    __tablename__ = 'usuarios'
    id = Column(Integer, primary_key=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default="viewer", nullable=False)
    is_active = Column(Boolean, default=True)
