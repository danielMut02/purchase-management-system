# 📦 Purchase Management System

A Full-Stack web application designed to manage, import, and analyze corporate purchases. Built to solve real-world data chaos: processing massive Excel files, cleaning dirty data (mixed currencies, null values), and providing real-time analytics through an interactive dashboard.

> **Project Status:** Functional MVP with Authentication (JWT), Role-Based Access Control (RBAC), Server-Side Pagination, and On-Premise ARM64 deployment (Raspberry Pi 5 / Podman).

---

## 🚀 Tech Stack

**Frontend:**
*   **React 19** + **TypeScript** (Type-safe UI)
*   **Vite** (Fast build tool)
*   **Tailwind CSS v4** (Utility-first styling)
*   **Recharts** (Data visualization)
*   **React Router v6** (Client-side routing)

**Backend:**
*   **Python 3.13**
*   **FastAPI** (High-performance API)
*   **SQLAlchemy 2.0** (ORM)
*   **Pandas** (Data processing & ETL)
*   **Pydantic** (Data validation)
*   **JWT & Bcrypt** (`python-jose`, `passlib`) for authentication and RBAC

**Database & DevOps:**
*   **PostgreSQL 15** (Relational database)
*   **Docker** & **Docker Compose** (Multi-stage builds, Nginx for frontend)
*   **Podman & systemd** (Production deployment on Raspberry Pi 5 ARM64)
*   **Nginx** (Reverse proxy `/api` + static frontend serving)

---

## ✨ Key Features

*   **Massive Excel Import (ETL):** Upload Excel (`.xsl` or `.xslx`) files and let Pandas do the magic. The system automatically handles:
    *   Hidden line breaks in column headers.
    *   Mixed currency formats (e.g., `1.520,00` vs `1,799.97`).
    *   Missing values (NaN) and auto-normalization.
*   **Smart Upsert Logic:** When importing, if a Provider, Manufacturer, Contract, or Division doesn't exist, the backend creates it on the fly to maintain referential integrity.
*   **Duplicate Prevention:** Prevents importing the same purchase line multiple times.
*   **Interactive Dashboard:** Dynamic KPIs (Total Spend per Currency) and charts (Spend by Division, Annual Evolution) using Recharts.
*   **Master-Detail Manual Entry:** A modal form that allows users to add a "Header" (Contract, Provider) and multiple "Product Lines" in a single database transaction.
*   **Advanced Search & Filters:** Server-side filtering by Year and Division, plus specific searches by Contract or Product.
*   **Server-Side Pagination & Filters:** Efficient pagination (`LIMIT`/`OFFSET`) with filters by Year and Division, plus contract and product search engines.
*   **Authentication & RBAC:**
    *   JWT-based login with `sessionStorage` (session isolated per browser tab).
    *   Public user registration (defaults to read-only `viewer` role).
    *   Two roles: **Admin** (read + write/upload) and **Viewer** (read-only).
    *   Admin-only **User Management** panel to change roles, activate/deactivate, or delete accounts.
*   **On-Premise Ready:** Multi-stage ARM64 images deployable on Raspberry Pi 5 with Podman, Nginx reverse proxy, and systemd auto-start.

---

## 📂 Project Architecture

The project follows a Monorepo structure, cleanly separating the frontend client, the backend API, and the infrastructure configuration.

```text
📦 purchase-management-system (root)
┣ 📂 backend/
┃ ┣ 📜 database.py             # SQLAlchemy engine and session configuration
┃ ┣ 📜 main.py                 # FastAPI application, CORS, and REST endpoints
┃ ┣ 📜 models.py               # SQLAlchemy database models (Tables & Relationships)
┃ ┣ 📜 schemas.py              # Pydantic schemas for data validation (Request/Response)
┃ ┣ 📜 security.py                # JWT creation, password hashing, verification
┃ ┣ 📜 requirements.txt        # Python dependencies
┃ ┗ 🐳 Dockerfile              # Backend container definition (Python 3.13-slim)
┣ 📂 frontend/
┃ ┣ 📂 src/
┃ ┃ ┣ 📜 api.ts                   # Centralized fetch wrapper (Bearer token + sessionStorage)
┃ ┃ ┣ 📜 App.tsx               # Main layout (Sidebar, Header) and Routing
┃ ┃ ┣ 📜 AuthContext.tsx          # Auth state, login/logout, role checking
┃ ┃ ┣ 📜 main.tsx              # React entry point (mounts App to the DOM)
┃ ┃ ┣ 📜 Dashboard.tsx         # Recharts analytics and KPIs
┃ ┃ ┣ 📜 DataTable.tsx         # Main purchases table, filters, and modal trigger
┃ ┃ ┣ 📜 NuevaCompraForm.tsx   # Master-Detail form for manual purchases
┃ ┃ ┣ 📜 ContratoSearch.tsx    # Search engine for specific contracts
┃ ┃ ┣ 📜 ProductoSearch.tsx    # Search engine for products/part numbers
┃ ┃ ┣ 📜 UploadExcel.tsx       # Drag-and-drop Excel uploader interface
┃ ┃ ┣ 📜 Login.tsx                # Login page
┃ ┃ ┣ 📜 Register.tsx             # Public registration page (Viewer role)
┃ ┃ ┣ 📜 Usuarios.tsx             # Admin user management panel
┃ ┃ ┣ 📜 types.ts              # TypeScript interfaces (Contracts with the backend)
┃ ┃ ┣ 📜 index.css             # Tailwind CSS configuration and custom theme
┃ ┃ ┗ 📜 vite-env.d.ts         # Vite TypeScript declarations
┃ ┣ 📜 index.html              # Main HTML template (sets title and favicon)
┃ ┣ 📜 nginx.conf                 # Reverse proxy (/api -> backend:8000) + SPA fallback
┃ ┣ 📜 package.json            # Node dependencies and scripts (using pnpm)
┃ ┣ 📜 tsconfig.json           # Base TypeScript configuration
┃ ┣ 📜 tsconfig.node.json      # TypeScript config for Vite Node scripts
┃ ┣ 📜 vite.config.ts          # Vite bundler configuration
┃ ┗ 🐳 Dockerfile              # Multi-stage build (Node build -> Nginx serve)
┣ 📜 docker-compose.yml        # Orchestration for db, backend, and frontend
┣ 📜 .env.example              # Template for environment variables (Database URL)
┣ 📜 .gitignore                # Excludes .env, node_modules, __pycache__, Excel data
┗ 📜 README.md                 # Project documentation
 ```
---
### 🔄 Data Flow

1. **Client:** React captures user input (login, Excel upload, filters, manual purchase).
    
2. **API / Auth:** Nginx proxies /api/* to FastAPI. JWT Bearer tokens are validated via dependencies (get_current_user, require_admin).
    
3. **Business Logic:** Pandas processes Excel files (cleaning/normalization). SQLAlchemy handles Upsert logic and database transactions.
    
4. **Database:** PostgreSQL stores normalized relational data and audit-ready user roles.
    
5. **Response:** Data is returned to React, updating tables, pagination, and Recharts dynamically.

---
## Local Deployment

The entire application is containerized. You don't need to install Python or Node.js locally to run it.

### Prerequisites
*   [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running.

### Installation Steps

1. **Clone the repository:**
   ```bash
   git clone https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
   cd YOUR_REPO_NAME
    ```

2. **Create a `.env` file in the root directory with the following environment variables:**
   ```bash
    POSTGRES_DB=compras_db
    POSTGRES_USER=admin
    POSTGRES_PASSWORD=your_secure_password
    DATABASE_URL=postgresql://admin:your_secure_password@db:5432/compras_db
    ```

3. **Build and run the containers:**
   ```bash
   docker compose up -d --build
    ```

4. **Access the application:**
  - **Frontend:** ```http://localhost```
  - **Backend API (Docs):** ```http://localhost:8000/docs```


---
## 🍓 On-Premise Deployment (Raspberry Pi 5 / Podman ARM64)

For offline or LAN-restricted environments, images can be cross-built on an x86 PC and transferred as tarballs:

1. **Build ARM64 images on PC (with Docker buildx):**

``` bash
docker buildx build --platform linux/arm64 -t tvssql-backend:arm64 -o type=docker,dest=backend_arm64.tar ./backend
docker buildx build --platform linux/arm64 -t tvssql-frontend:arm64 -o type=docker,dest=frontend_arm64.tar ./frontend
docker pull --platform linux/arm64 postgres:15-alpine
docker save -o postgres_arm64.tar postgres:15-alpine
```

2. **On Raspberry Pi 5 (ARM64 Raspberry Pi OS + Podman):**

``` bash
podman load -i backend_arm64.tar
podman load -i frontend_arm64.tar
podman load -i postgres_arm64.tar
```

3. **Migrate database:**

``` bash
docker compose exec -T db pg_dump -U admin -d {db_name} -Fc -f /tmp/compras_db.dump
docker cp "$(docker compose ps -q db):/tmp/{db_name}.dump" ./{db_name}.dump
# Transfer to Pi, then:
podman cp {db_name}.dump tvs_db:/tmp/{db_name}.dump
podman exec -it tvs_db pg_restore -U admin -d {db_name} --clean --if-exists /tmp/{db_name}.dump
```

4. **Auto-start with systemd:** Three oneshot services (tvs-db.service, tvs-backend.service, tvs-frontend.service) start containers in order on boot, using pg_isready as a readiness gate.

---

## 🧠 Engineering Notes & AI Integration

- **Prompt Engineering & Code Review:** This project was accelerated using local LLMs (Ollama/Qwen). My primary role was: performing rigorous code reviews, fixing TypeScript strict-mode hallucinations, and correcting SQLAlchemy concurrency issues (like missing `db.flush()` before accessing Foreign Key IDs).
    
- **Data Integrity:** Used SQLAlchemy's `func.sum` and `group_by` directly in PostgreSQL to offload heavy aggregation logic from the frontend to the database engine.
    
- **Security First:** `.env` files and local Excel data folders are strictly excluded from version control via `.gitignore`.

## 🗺️ Roadmap (Next Steps)

☑ Implement JWT Authentication.
    
☑ Role-Based Access Control (RBAC): Admin vs Viewer + User Management.
    
☑ Server-side pagination for large datasets.
    
□ Edit/Delete functionality for existing purchases.

□ Catalogs CRUD view (Providers, Manufacturers, Divisions).

## 📸 Screenshots

**Dashboard:** 

![Dashboard](/assets/Dashboard.png)
    
**Purchases Table:** 

![Table](/assets/Panel%20de%20Compras.png)

**Add a New Purchase**

![New](/assets/Introducir%20Nueva%20Compra.png)