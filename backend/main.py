from fastapi import FastAPI, Depends, File, UploadFile, HTTPException, Query
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from sqlalchemy import func
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
from typing import List, Optional
from io import BytesIO
import os
from datetime import datetime
from dotenv import load_dotenv
from jose import JWTError, jwt

# Importar configuración de base de datos (incluyendo SessionLocal)
from database import engine, get_db, Base, SessionLocal

# Importar TODOS los modelos (incluyendo Usuario)
from models import (
    Proveedor, RegistroCompra, Fabricante, Contrato, 
    Division, Producto, UnidadMedida, Moneda, Incoterm, Usuario
)

# Importar Schemas (incluyendo los de auth y paginación)
from schemas import (
    RegistroCompraSchema, RegistroCompraCreate, PaginatedRegistroSchema, CompraMultipleCreate,
    Token, UsuarioCreate, UsuarioResponse, UsuarioRegister, UsuarioUpdate
)

# Importar utilidades de seguridad
from security import SECRET_KEY, ALGORITHM, verify_password, get_password_hash, create_access_token

load_dotenv()

app = FastAPI(
    title="API de Gestión de Compras",
    description="API para cargar Excel y gestionar compras",
    version="1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # En producción, restringir a tus dominios
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Crear tablas
Base.metadata.create_all(bind=engine)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

# --- DEPENDENCIAS DE AUTENTICACIÓN ---
def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> Usuario:
    credentials_exception = HTTPException(
        status_code=401,
        detail="No se pudieron validar las credenciales",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        email: str = payload.get("sub")
        if email is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    user = db.query(Usuario).filter(Usuario.email == email).first()
    if user is None or not user.is_active:
        raise credentials_exception
    return user

def require_admin(current_user: Usuario = Depends(get_current_user)) -> Usuario:
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Permisos insuficientes: se requiere rol administrador")
    return current_user

# --- AUTO-CREACIÓN DE USUARIOS INICIALES (Si la tabla está vacía) ---
def seed_default_users():
    db = SessionLocal()
    try:
        # Si ya existen usuarios (p. ej. tras migrar la BD), no hacemos nada
        if db.query(Usuario).count() > 0:
            return

        admin_email = os.getenv("ADMIN_EMAIL")
        admin_password = os.getenv("ADMIN_PASSWORD")
        viewer_email = os.getenv("VIEWER_EMAIL")
        viewer_password = os.getenv("VIEWER_PASSWORD")

        if not admin_email or not admin_password:
            raise RuntimeError(
                "ADMIN_EMAIL y ADMIN_PASSWORD deben estar definidos en .env para crear usuarios iniciales"
            )

        if len(admin_password) < 8:
            raise RuntimeError("ADMIN_PASSWORD debe tener al menos 8 caracteres")

        users = [
            Usuario(
                email=admin_email.strip().lower(),
                hashed_password=get_password_hash(admin_password),
                role="admin"
            )
        ]

        if viewer_email and viewer_password:
            if len(viewer_password) < 8:
                raise RuntimeError("VIEWER_PASSWORD debe tener al menos 8 caracteres")
            users.append(
                Usuario(
                    email=viewer_email.strip().lower(),
                    hashed_password=get_password_hash(viewer_password),
                    role="viewer"
                )
            )

        db.add_all(users)
        db.commit()
        print(f"Usuarios iniciales creados: {[u.email for u in users]}")
    finally:
        db.close()

seed_default_users()

# --- ENDPOINTS DE AUTENTICACIÓN ---
@app.post("/api/auth/login", response_model=Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(Usuario).filter(Usuario.email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Correo o contraseña incorrectos")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Usuario desactivado")
    
    access_token = create_access_token(data={"sub": user.email, "role": user.role})
    return {"access_token": access_token, "token_type": "bearer", "role": user.role, "email": user.email}

@app.post("/api/auth/register", response_model=UsuarioResponse)
def register_user(user_data: UsuarioRegister, db: Session = Depends(get_db)):
    # 1. Validaciones básicas
    email_limpio = user_data.email.strip().lower()
    if "@" not in email_limpio or "." not in email_limpio:
        raise HTTPException(status_code=400, detail="Correo electrónico no válido")
    
    # Tener una validación de contraseña más estricta (pendiente)
    if len(user_data.password) < 6:
        raise HTTPException(status_code=400, detail="La contraseña debe tener al menos 6 caracteres")

    # 2. Evitar duplicados (ignorando mayúsculas)
    existe = db.query(Usuario).filter(func.lower(Usuario.email) == email_limpio).first()
    if existe:
        raise HTTPException(status_code=400, detail="El correo ya está registrado")

    # 3. Crear SIEMPRE con rol 'viewer' por seguridad
    # Para aprobación manual del admin, cambiar a is_active=False
    new_user = Usuario(
        email=email_limpio,
        hashed_password=get_password_hash(user_data.password),
        role="viewer",
        is_active=True
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

# =============================================
# FUNCIONES DE UTILIDAD
# =============================================

def safe_float(value, default: float = 0.0) -> float:
    """Convierte a float manejando formatos americanos y europeos."""
    if pd.isna(value) or str(value).strip().lower() in ('', 'n/a', 'null', 'none'):
        return default
    if isinstance(value, (int, float)):
        return float(value)
    
    s = str(value).strip()
    # Lógica para separar miles y decimales
    if '.' in s and ',' in s:
        if s.rfind(',') > s.rfind('.'): # Europeo: 1.520,00
            s = s.replace('.', '').replace(',', '.')
        else: # Americano: 1,520.00
            s = s.replace(',', '')
    elif ',' in s: # Solo coma: 1520,00
        s = s.replace(',', '.')
    elif s.count('.') > 1: # Múltiples puntos: 1.520.00
        parts = s.split('.')
        s = ''.join(parts[:-1]) + '.' + parts[-1]
        
    try:
        return float(s)
    except ValueError:
        return default


def safe_date(value) -> Optional[datetime]:
    """Convierte fechas de forma segura."""
    if pd.isna(value):
        return None
    try:
        return pd.to_datetime(value).date() if isinstance(pd.to_datetime(value), datetime) else None
    except Exception:
        return None


def is_valid_excel_extension(filename: str) -> bool:
    """Valida que la extensión sea .xlsx o .xls"""
    return filename.lower().endswith(('.xlsx', '.xls'))


# =============================================
# ENDPOINTS DE LA API
# =============================================

# --- Sistema de login y registro de usuarios ---
@app.get("/api/auth/me", response_model=UsuarioResponse)
def get_me(current_user: Usuario = Depends(get_current_user)):
    return current_user

@app.post("/api/auth/users", response_model=UsuarioResponse)
def create_user(user_data: UsuarioCreate, db: Session = Depends(get_db), admin: Usuario = Depends(require_admin)):
    if db.query(Usuario).filter(Usuario.email == user_data.email).first():
        raise HTTPException(status_code=400, detail="El correo ya está registrado")
    new_user = Usuario(
        email=user_data.email,
        hashed_password=get_password_hash(user_data.password),
        role=user_data.role
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

# --- Endpoints de funcionalidades de la App ---

@app.get("/api/dashboard")
def get_dashboard_data(db: Session = Depends(get_db), current_user: Usuario = Depends(get_current_user)):
    # 1. KPIs y Gasto por Moneda
    gasto_moneda = db.query(
        Moneda.codigo, 
        func.sum(RegistroCompra.precio * RegistroCompra.cantidad)
    ).join(RegistroCompra).group_by(Moneda.codigo).all()

    total_compras = db.query(func.count(RegistroCompra.id)).scalar()
    total_proveedores = db.query(func.count(Proveedor.id)).scalar()
    total_contratos = db.query(func.count(Contrato.id)).scalar()

    # 2. Gasto por División (Gráfico Donut)
    gasto_division = db.query(
        Division.nombre, 
        func.sum(RegistroCompra.precio * RegistroCompra.cantidad)
    ).join(RegistroCompra).group_by(Division.nombre).all()

    # 3. Top 5 Proveedores (Gráfico de Barras)
    top_proveedores = db.query(
        Proveedor.nombre, 
        func.sum(RegistroCompra.precio * RegistroCompra.cantidad)
    ).join(RegistroCompra).group_by(Proveedor.nombre).order_by(
        func.sum(RegistroCompra.precio * RegistroCompra.cantidad).desc()
    ).limit(5).all()

    # 4. Evolución por Año (Gráfico de Tendencia)
    gasto_anual = db.query(
        func.extract('year', RegistroCompra.fecha_comite).label('anio'),
        func.sum(RegistroCompra.precio * RegistroCompra.cantidad)
    ).filter(RegistroCompra.fecha_comite.isnot(None)).group_by('anio').order_by('anio').all()

    # 5. Últimas 5 compras (Mini Tabla)
    ultimas_compras_db = db.query(RegistroCompra).order_by(RegistroCompra.id.desc()).limit(5).all()
    ultimas_compras = [{
        "id": c.id,
        "fecha": c.fecha_comite,
        "proveedor": c.proveedor.nombre if c.proveedor else "N/A",
        "producto": c.producto.descripcion if c.producto else "N/A",
        "precio": float(c.precio),
        "moneda": c.moneda.codigo if c.moneda else "N/A"
    } for c in ultimas_compras_db]

    return {
        "kpis": {
            "total_compras": total_compras,
            "total_proveedores": total_proveedores,
            "total_contratos": total_contratos,
            "gasto_moneda": [{"moneda": g[0], "total": float(g[1] or 0)} for g in gasto_moneda]
        },
        "gasto_division": [{"name": d[0] if d[0] else "N/A", "value": float(d[1] or 0)} for d in gasto_division if d[0] and str(d[0]).lower() != 'nan'],
        "top_proveedores": [{"name": p[0], "value": float(p[1] or 0)} for p in top_proveedores],
        "gasto_anual": [{"anio": str(int(a[0])), "total": float(a[1] or 0)} for a in gasto_anual if a[0] is not None],
        "ultimas_compras": ultimas_compras
    }

@app.get("/api/compras", response_model=PaginatedRegistroSchema)
def get_registros_compras(
    db: Session = Depends(get_db),
    current_user: Usuario = Depends(get_current_user),
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    year: Optional[int] = None,
    division: Optional[str] = None
):
    query = db.query(RegistroCompra)

    # Aplicar filtro por año si viene en la URL
    if year:
        query = query.filter(func.extract('year', RegistroCompra.fecha_comite) == year)
    
    # Aplicar filtro por división si viene en la URL
    if division:
        query = query.join(Division).filter(Division.nombre == division)

    # Contar el total de registros que coinciden con los filtros
    total = query.count()

    # Aplicar paginación y orden (los más recientes primero)
    registros = query.order_by(RegistroCompra.id.desc()).offset((page - 1) * limit).limit(limit).all()
    
    resultado = []
    for r in registros:
        resultado.append({
            "id": r.id,
            "no_registro": r.no_registro,
            "cantidad": r.cantidad,
            "precio": r.precio,
            "fecha_comite": r.fecha_comite,
            # Extraemos los textos de las relaciones de forma segura
            "division": r.division.nombre if r.division else "N/A",
            "contrato": r.contrato.codigo_contrato if r.contrato else "N/A",
            "producto": r.producto.descripcion if r.producto else "N/A",
            "proveedor": r.proveedor.nombre if r.proveedor else "N/A",
            "incoterm": r.incoterm.codigo if r.incoterm else "N/A",
            "moneda": r.moneda.codigo if r.moneda else "N/A",
            "unidad_medida": r.unidad_medida.abreviatura if r.unidad_medida else "N/A",
            "fabricante": r.producto.fabricante.nombre if (r.producto and r.producto.fabricante) else "N/A"
        })
        
    return {
        "items": resultado,
        "total": total,
        "page": page,
        "limit": limit
    }


@app.get("/api/catalogos")
def get_catalogos(db: Session = Depends(get_db), current_user: Usuario = Depends(get_current_user)):
    proveedores = db.query(Proveedor).all()
    fabricantes = db.query(Fabricante).all()
    contratos = db.query(Contrato).all()

    # Obtener años únicos de la fecha_comite
    anios_result = db.query(func.extract('year', RegistroCompra.fecha_comite).label('anio')).distinct().all()
    anios = sorted([int(a[0]) for a in anios_result if a[0] is not None], reverse=True)

    # Obtener divisiones únicas
    divisiones_result = db.query(Division.nombre).all()
    divisiones = sorted([d[0] for d in divisiones_result if d[0] is not None])

    return {
        "proveedores": [{"id": p.id, "nombre": p.nombre} for p in proveedores],
        "fabricantes": [{"id": f.id, "nombre": f.nombre} for f in fabricantes],
        "contratos": [{"id": c.id, "nombre": c.codigo_contrato} for c in contratos],
        "anios": anios,
        "divisiones": divisiones
    }


@app.post("/api/upload-excel", response_model=dict)
async def upload_excel(
    file: UploadFile = File(...), 
    db: Session = Depends(get_db),
    admin: Usuario = Depends(require_admin),
    skip_duplicates: bool = True  # Opcional: si False, permite sobrescribir datos
):
    """
    Cargar un archivo Excel con datos de compras.
    
    - Valida la extensión del archivo (.xlsx o .xls)
    - Limpia y valida columnas obligatorias
    - Convierte valores seguros (numéricos y fechas)
    - Maneja errores por fila sin detener todo el proceso si skip_duplicates=False
    """
    # 1. Validar tipo de archivo
    if not is_valid_excel_extension(file.filename):
        raise HTTPException(
            status_code=400, 
            detail=f"Archivo no válido: {file.filename}. Solo se permiten .xlsx o .xls."
        )

    try:
        content = await file.read()
        df = pd.read_excel(BytesIO(content))

        # 2. LIMPIEZA DE CABECERAS
        df.columns = df.columns.str.strip()

        # 3. VALIDACIÓN DE COLUMNAS OBLIGATORIAS
        columnas_requeridas = [
            'No.', 'Division', 'Ctto', 'Fabricante', '# de parte', 
            'Descripción', 'Cant.', 'UM', 'Precio', 'Moneda', 
            'Incot.', 'Proveedor', 'Fecha Comité'
        ]
        
        columnas_faltantes = [col for col in columnas_requeridas if col not in df.columns]
        
        if columnas_faltantes:
            raise HTTPException(
                status_code=400, 
                detail=f"El archivo Excel no tiene el formato correcto. Faltan las columnas: {', '.join(columnas_faltantes)}"
            )

        # 4. PROCESAR FILAS
        registros_nuevos = 0
        registros_skiped = 0
        
        for index, row in df.iterrows():
            
            # 1. DIVISIÓN (crear si no existe)
            # Extraemos el valor crudo y lo pasamos a string, quitando espacios
            div_raw = row['División']
            div_nombre = str(div_raw).strip()
            
            # Validamos si es nulo, vacío o si literalmente dice 'nan'
            if pd.isna(div_raw) or div_nombre.lower() in ('nan', 'none', ''):
                div_nombre = 'N/A'

            # Buscamos si ya existe (ignorando mayúsculas/minúsculas)
            division = db.query(Division).filter(Division.nombre.ilike(div_nombre)).first()

            if not division:
                division = Division(nombre=div_nombre)
                db.add(division)
                db.flush()

            # 2. CONTRATO (solo crear si no existe y es diferente)
            contrato = db.query(Contrato).filter_by(codigo_contrato=str(row['Ctto'])).first()
            if not contrato:
                contrato = Contrato(codigo_contrato=str(row['Ctto']))
                db.add(contrato)
                db.flush()

            # 3. FABRICANTE
            fabricante = db.query(Fabricante).filter_by(nombre=str(row['Fabricante'])).first()
            if not fabricante:
                fabricante = Fabricante(nombre=str(row['Fabricante']))
                db.add(fabricante)
                db.flush()

            # 4. PRODUCTO
            num_parte_str = str(row['# de parte']).strip().replace(' ', '')
            producto = db.query(Producto).filter_by(num_parte=num_parte_str).first()
            
            if not producto:
                producto = Producto(
                    num_parte=num_parte_str, 
                    descripcion=str(row['Descripción']), 
                    id_fabricante=fabricante.id
                )
                db.add(producto)
                db.flush()

            # 5. UNIDAD DE MEDIDA
            um = db.query(UnidadMedida).filter_by(abreviatura=str(row['UM'])).first()
            if not um:
                um = UnidadMedida(abreviatura=str(row['UM']))
                db.add(um)
                db.flush()

            # 6. MONEDA
            moneda_str = str(row['Moneda']).strip().upper()
            # Validamos que tenga 3 letras, si no, por defecto es EUR
            if len(moneda_str) != 3 or not moneda_str.isalpha():
                moneda_str = 'EUR'
                
            moneda = db.query(Moneda).filter_by(codigo=moneda_str).first()
            if not moneda:
                moneda = Moneda(codigo=moneda_str)
                db.add(moneda)
                db.flush()

            # 7. INCOTERM
            incoterm = db.query(Incoterm).filter_by(codigo=str(row['Incot.'])).first()
            if not incoterm:
                incoterm = Incoterm(codigo=str(row['Incot.']))
                db.add(incoterm)
                db.flush()

            # 8. PROVEEDOR
            proveedor = db.query(Proveedor).filter_by(nombre=str(row['Proveedor'])).first()
            if not proveedor:
                proveedor = Proveedor(nombre=str(row['Proveedor']))
                db.add(proveedor)
                db.flush()

            # Manejo seguro de la fecha
            fecha_val = row['Fecha Comité']
            fecha_comite = safe_date(fecha_val)

            # Buscamos si ya hay una compra con ese número de registro
            existe = db.query(RegistroCompra).filter_by(no_registro=str(row['No.'])).first()
            
            if existe:
                # Si ya existe, saltamos a la siguiente fila del Excel
                continue

            # 9. REGISTRO DE COMPRA (Evitar duplicados si skip_duplicates=True)
            registro_compra = RegistroCompra(
                row_id=int(row.name) + 1 if hasattr(row, 'name') else index + 1,
                no_registro=str(row['No.']),
                id_division=division.id,
                id_contrato=contrato.id,
                id_producto=None if producto is None else producto.id,
                cantidad=safe_float(row['Cant.'], default=0),
                id_um=um.id,
                precio=safe_float(row['Precio'], default=0),
                id_moneda=moneda.id,
                id_incoterm=incoterm.id,
                id_proveedor=proveedor.id,
                fecha_comite=fecha_comite
            )
            
            db.add(registro_compra)
            db.flush()
            registros_nuevos += 1

        db.commit()
        
        return {
            "message": "Excel file uploaded and data processed successfully",
            "registros_creados": registros_nuevos,
            "archivo_subido": file.filename
        }
        
    except HTTPException:
        # Re-encontrar errores de validación (archivo inválido, columnas faltantes)
        raise
    except Exception as e:
        db.rollback()
        import logging
        logging.error(f"Error procesando archivo Excel: {str(e)}")
        # Opcional: devolver mensaje genérico para no exponer detalles internos
        raise HTTPException(status_code=500, detail="Ocurrió un error interno al procesar el archivo.")
    finally:
        await file.close()


@app.post("/api/compras", response_model=RegistroCompraSchema)
def create_compra_manual(compra: RegistroCompraCreate, db: Session = Depends(get_db), admin: Usuario = Depends(require_admin)):
    try:
        # 1. Buscar o crear catálogos
        division = db.query(Division).filter(Division.nombre.ilike(compra.division)).first()
        if not division:
            division = Division(nombre=compra.division)
            db.add(division)
            db.flush()

        contrato = db.query(Contrato).filter(Contrato.codigo_contrato.ilike(compra.contrato)).first()
        if not contrato:
            contrato = Contrato(codigo_contrato=compra.contrato)
            db.add(contrato)
            db.flush()

        fabricante = db.query(Fabricante).filter(Fabricante.nombre.ilike(compra.fabricante)).first()
        if not fabricante:
            fabricante = Fabricante(nombre=compra.fabricante)
            db.add(fabricante)
            db.flush()

        producto = db.query(Producto).filter(Producto.num_parte == compra.num_parte).first()
        if not producto:
            producto = Producto(num_parte=compra.num_parte, descripcion=compra.descripcion, id_fabricante=fabricante.id)
            db.add(producto)
            db.flush()

        um = db.query(UnidadMedida).filter(UnidadMedida.abreviatura == compra.unidad_medida).first()
        if not um:
            um = UnidadMedida(abreviatura=compra.unidad_medida)
            db.add(um)
            db.flush()

        moneda = db.query(Moneda).filter(Moneda.codigo == compra.moneda).first()
        if not moneda:
            moneda = Moneda(codigo=compra.moneda)
            db.add(moneda)
            db.flush()

        incoterm = db.query(Incoterm).filter(Incoterm.codigo == compra.incoterm).first()
        if not incoterm:
            incoterm = Incoterm(codigo=compra.incoterm)
            db.add(incoterm)
            db.flush()

        proveedor = db.query(Proveedor).filter(Proveedor.nombre.ilike(compra.proveedor)).first()
        if not proveedor:
            proveedor = Proveedor(nombre=compra.proveedor)
            db.add(proveedor)
            db.flush()

        # 2. Crear la compra
        # Usamos un row_id aleatorio o basado en el tiempo para evitar conflictos
        import time
        nuevo_row_id = int(time.time())

        nueva_compra = RegistroCompra(
            row_id=nuevo_row_id,
            no_registro=compra.no_registro,
            id_division=division.id,
            id_contrato=contrato.id,
            id_producto=producto.id,
            cantidad=compra.cantidad,
            id_um=um.id,
            precio=compra.precio,
            id_moneda=moneda.id,
            id_incoterm=incoterm.id,
            id_proveedor=proveedor.id,
            fecha_comite=compra.fecha_comite
        )
        
        db.add(nueva_compra)
        db.commit()
        db.refresh(nueva_compra)

        # Devolver el formato que espera el frontend
        return {
            "id": nueva_compra.id,
            "no_registro": nueva_compra.no_registro,
            "cantidad": nueva_compra.cantidad,
            "precio": nueva_compra.precio,
            "fecha_comite": nueva_compra.fecha_comite,
            "division": division.nombre,
            "contrato": contrato.codigo_contrato,
            "producto": producto.descripcion,
            "proveedor": proveedor.nombre,
            "incoterm": incoterm.codigo,
            "moneda": moneda.codigo,
            "unidad_medida": um.abreviatura,
            "fabricante": fabricante.nombre
        }

    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/compras/bulk")
def create_multiples_compras(payload: CompraMultipleCreate, db: Session = Depends(get_db), admin: Usuario = Depends(require_admin)):
    try:
        # 1. Resolver Cabecera (División, Contrato, Proveedor)
        division = db.query(Division).filter(Division.nombre.ilike(payload.division)).first()
        if not division:
            division = Division(nombre=payload.division)
            db.add(division); db.flush()

        contrato = db.query(Contrato).filter(Contrato.codigo_contrato.ilike(payload.contrato)).first()
        if not contrato:
            contrato = Contrato(codigo_contrato=payload.contrato)
            db.add(contrato); db.flush()

        proveedor = db.query(Proveedor).filter(Proveedor.nombre.ilike(payload.proveedor)).first()
        if not proveedor:
            proveedor = Proveedor(nombre=payload.proveedor)
            db.add(proveedor); db.flush()

        # 2. Iterar y guardar cada línea de producto
        import time
        base_row_id = int(time.time())
        contador = 0

        for item in payload.items:
            # Resolver Fabricante, Producto, UM, Moneda, Incoterm por cada item
            fabricante = db.query(Fabricante).filter(Fabricante.nombre.ilike(item.fabricante)).first()
            if not fabricante:
                fabricante = Fabricante(nombre=item.fabricante)
                db.add(fabricante); db.flush()

            producto = db.query(Producto).filter(Producto.num_parte == item.num_parte).first()
            if not producto:
                producto = Producto(num_parte=item.num_parte, descripcion=item.descripcion, id_fabricante=fabricante.id)
                db.add(producto); db.flush()

            um = db.query(UnidadMedida).filter(UnidadMedida.abreviatura == item.unidad_medida).first()
            if not um:
                um = UnidadMedida(abreviatura=item.unidad_medida)
                db.add(um); db.flush()

            moneda = db.query(Moneda).filter(Moneda.codigo == item.moneda).first()
            if not moneda:
                moneda = Moneda(codigo=item.moneda)
                db.add(moneda); db.flush()

            incoterm = db.query(Incoterm).filter(Incoterm.codigo == item.incoterm).first()
            if not incoterm:
                incoterm = Incoterm(codigo=item.incoterm)
                db.add(incoterm); db.flush()

            # Crear el registro de compra para esta línea
            contador += 1
            nueva_compra = RegistroCompra(
                row_id=base_row_id + contador, 
                no_registro=f"{payload.no_registro_base}-{contador}", # Ej: 9999-1, 9999-2
                id_division=division.id,
                id_contrato=contrato.id,
                id_producto=producto.id,
                cantidad=item.cantidad,
                id_um=um.id,
                precio=item.precio,
                id_moneda=moneda.id,
                id_incoterm=incoterm.id,
                id_proveedor=proveedor.id,
                fecha_comite=payload.fecha_comite
            )
            db.add(nueva_compra)

        db.commit()
        return {"message": f"Se guardaron {contador} líneas de compra correctamente."}

    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/contratos/{codigo_contrato}")
def get_contrato(codigo_contrato: str, db: Session = Depends(get_db), current_user: Usuario = Depends(get_current_user)):
    # Buscamos el contrato
    contrato = db.query(Contrato).filter(
        func.trim(Contrato.codigo_contrato).ilike(codigo_contrato.strip())
    ).first()
    if not contrato:
        raise HTTPException(status_code=404, detail="Contrato no encontrado")
    
    # Formateamos la respuesta tal como la espera el frontend (ContratoSearch.tsx)
    return {
        "contrato": {
            "id": contrato.id,
            "codigo_contrato": contrato.codigo_contrato
        },
        "compras": [
            {
                "id": compra.id,
                "no_registro": compra.no_registro,
                "producto": compra.producto.descripcion if compra.producto else "N/A",
                "cantidad": compra.cantidad,
                "unidad_medida": compra.unidad_medida.abreviatura if compra.unidad_medida else "N/A",
                "precio": compra.precio,
                "moneda": compra.moneda.codigo if compra.moneda else "N/A"
            }
            for compra in contrato.registros_compras
        ]
    }

@app.get("/api/productos/buscar", response_model=List[RegistroCompraSchema])
def buscar_productos(q: str, db: Session = Depends(get_db), current_user: Usuario = Depends(get_current_user)):
    # Si el término de búsqueda está vacío, devolvemos una lista vacía
    if not q or len(q.strip()) == 0:
        return []

    # Buscamos coincidencias en el número de parte O en la descripción
    termino = f"%{q.strip()}%"
    registros = db.query(RegistroCompra).join(Producto).filter(
        (Producto.num_parte.ilike(termino)) | 
        (Producto.descripcion.ilike(termino))
    ).all()

    resultado = []
    for r in registros:
        resultado.append({
            "id": r.id,
            "no_registro": r.no_registro,
            "cantidad": r.cantidad,
            "precio": r.precio,
            "fecha_comite": r.fecha_comite,
            "division": r.division.nombre if r.division else "N/A",
            "contrato": r.contrato.codigo_contrato if r.contrato else "N/A",
            "producto": r.producto.descripcion if r.producto else "N/A",
            "proveedor": r.proveedor.nombre if r.proveedor else "N/A",
            "incoterm": r.incoterm.codigo if r.incoterm else "N/A",
            "moneda": r.moneda.codigo if r.moneda else "N/A",
            "unidad_medida": r.unidad_medida.abreviatura if r.unidad_medida else "N/A",
            "fabricante": r.producto.fabricante.nombre if (r.producto and r.producto.fabricante) else "N/A"
        })
    return resultado

# --- GESTIÓN DE USUARIOS (Solo Admin) ---

@app.get("/api/auth/users", response_model=List[UsuarioResponse])
def list_users(db: Session = Depends(get_db), admin: Usuario = Depends(require_admin)):
    return db.query(Usuario).order_by(Usuario.id.asc()).all()

@app.patch("/api/auth/users/{user_id}", response_model=UsuarioResponse)
def update_user(
    user_id: int,
    user_update: UsuarioUpdate,
    db: Session = Depends(get_db),
    admin: Usuario = Depends(require_admin)
):
    user = db.query(Usuario).filter(Usuario.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    # Protección: el admin no puede quitarse su propio rol ni desactivarse a sí mismo
    if user.id == admin.id:
        if user_update.role is not None and user_update.role != "admin":
            raise HTTPException(status_code=400, detail="No puedes quitarte tu propio rol de administrador")
        if user_update.is_active is False:
            raise HTTPException(status_code=400, detail="No puedes desactivar tu propia cuenta")

    if user_update.role is not None:
        if user_update.role not in ("admin", "viewer"):
            raise HTTPException(status_code=400, detail="Rol no válido. Usa 'admin' o 'viewer'")
        user.role = user_update.role

    if user_update.is_active is not None:
        user.is_active = user_update.is_active

    db.commit()
    db.refresh(user)
    return user

@app.delete("/api/auth/users/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin: Usuario = Depends(require_admin)
):
    user = db.query(Usuario).filter(Usuario.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    if user.id == admin.id:
        raise HTTPException(status_code=400, detail="No puedes eliminar tu propia cuenta")

    db.delete(user)
    db.commit()
    return {"message": "Usuario eliminado correctamente"}