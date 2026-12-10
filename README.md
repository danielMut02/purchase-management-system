# 📦 Purchase Management System

A Full-Stack web application designed to manage, import, and analyze corporate purchases. Built to solve real-world data chaos: processing massive Excel files, cleaning dirty data (mixed currencies, null values), and providing real-time analytics through an interactive dashboard.

> **Project Status:** MVP (Minimum Viable Product) - Functional.

> **Next Milestone:** JWT Authentication & Role-Based Access Control (RBAC).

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

**Database & DevOps:**
*   **PostgreSQL 15** (Relational database)
*   **Docker** & **Docker Compose** (Multi-stage builds, Nginx for frontend)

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

---

## 🏗️ Architecture & Local Deployment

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
  - **Frontend:** ```http://localhost:80```
  - **Backend API (Docs):** ```http://localhost:8000/docs```

---

## 🧠 Engineering Notes & AI Integration

- **Prompt Engineering & Code Review:** This project was accelerated using local LLMs (Ollama/Qwen). My primary role was: performing rigorous code reviews, fixing TypeScript strict-mode hallucinations, and correcting SQLAlchemy concurrency issues (like missing `db.flush()` before accessing Foreign Key IDs).
    
- **Data Integrity:** Used SQLAlchemy's `func.sum` and `group_by` directly in PostgreSQL to offload heavy aggregation logic from the frontend to the database engine.
    
- **Security First:** `.env` files and local Excel data folders are strictly excluded from version control via `.gitignore`.

## 🗺️ Roadmap (Next Steps)

□ Implement JWT Authentication.
    
□  Role-Based Access Control (RBAC): "Admin" (Write access) vs "Viewer" (Read-only).
    
□ Server-side pagination for large datasets.
    
□ Edit/Delete functionality for existing purchases.

## 📸 Screenshots

**Dashboard:** 

![Dashboard](/assets/Dashboard.png)
    
**Purchases Table:** 

![Table](/assets/Panel%20de%20Compras.png)

**Add a New Purchase**

![New](/assets/Introducir%20Nueva%20Compra.png)