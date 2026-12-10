import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base
from dotenv import load_dotenv

# Cargar variables de entorno desde el archivo .env
load_dotenv()

# Obtener la URL de la base de datos.
# Si no encuentra la variable (ej. en pruebas locales sin Docker), usa una por defecto.
SQLALCHEMY_DATABASE_URL = os.getenv(
    "DATABASE_URL", 
    "postgresql://myuser:mypassword@localhost:5432/mydatabase"
)

# Crear el motor (engine) de la base de datos
engine = create_engine(SQLALCHEMY_DATABASE_URL)

# Crear una fábrica de sesiones (cada petición HTTP tendrá su propia sesión)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Clase base para que nuestros modelos (models.py) hereden de ella
Base = declarative_base()

# Dependencia de FastAPI para obtener y cerrar la sesión de la BD automáticamente
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()