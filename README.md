# SHERLOCK AI – Autonomous Enterprise Data Detective

<div align="center">

![SHERLOCK AI Banner](https://img.shields.io/badge/SHERLOCK%20AI-Autonomous%20Data%20Detective-6366F1?style=for-the-badge&logo=python&logoColor=white)
<br/>
[![Python 3.11+](https://img.shields.io/badge/python-3.11+-3776AB.svg?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![HTML5](https://img.shields.io/badge/HTML5-Semantic%20SPA-E34F26.svg?style=flat-square&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-Light%20%26%20Dark%20UI-1572B6.svg?style=flat-square&logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![JavaScript ES6+](https://img.shields.io/badge/JavaScript-Vanilla%20ES6%2B-F7DF1E.svg?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688.svg?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![LangGraph](https://img.shields.io/badge/LangGraph-Multi--Agent-FF6F00.svg?style=flat-square)](https://langchain-ai.github.io/langgraph/)
[![DuckDB](https://img.shields.io/badge/DuckDB-In--Memory%20OLAP-FFF000.svg?style=flat-square&logo=duckdb&logoColor=black)](https://duckdb.org)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](https://opensource.org/licenses/MIT)

**A Python-first autonomous AI analytics SaaS platform built primarily with Python (FastAPI, LangGraph, DuckDB, Pandas, Scikit-learn, Jinja2), HTML5, CSS3, and lightweight JavaScript. Upload CSV, Excel, and JSON datasets or connect live SQL databases and investigate complex business questions with evidence-based reasoning.**

[Features](#-key-features) • [Architecture](#-multi-agent-langgraph-architecture) • [Quickstart](#-quickstart--local-development) • [Application Pages](#-12-enterprise-application-pages) • [Security & AST Sandbox](#-security--ast-sql-guardrails) • [Deployment](#-production-deployment)

</div>

---

## 🔍 The Sherlock AI Difference

Traditional BI tools require data engineers to write complex queries and maintain brittle dashboards, while generic chatbots hallucinate numbers without running real calculations.

**SHERLOCK AI** uses a **Python-first full-stack architecture**: FastAPI + Jinja2 server-rendered HTML templates, custom CSS, minimal Chart.js/DOM JavaScript, and a deterministic analytical core:
- **Python-First Stack (~68% Python)**: Backend API, 7-agent LangGraph orchestration, DuckDB SQL sandbox, ML analytics, PDF/Excel reporting, and all 12 web pages (`backend/app/web/routes.py` + Jinja2 templates) are driven by Python.
- **Pure HTML, CSS & Minimal JS (~2% JS)**: Zero Node.js or build steps. Clean HTML5 templates (`frontend/templates/`), responsive Light/Dark CSS3 (`frontend/css/styles.css`), and lightweight `main.js` for Chart.js canvases and SQL/upload helpers.
- **Zero Hallucination Guarantee**: Every analytical insight is backed by AST-validated DuckDB SQL execution, NumPy/Scikit-learn models, and empirical evidence cards.
- **7-Agent LangGraph Workflow**: Specialized agents collaborate via explicit state transitions with validation, timeouts, and error handling.
- **Deterministic Offline Mode**: Includes a built-in local analytical engine that executes SQL queries and statistics offline without paid LLM API keys (with optional OpenAI GPT-4o and Google Gemini 1.5 Pro integration).

---

## 🚀 Key Features

### 1. Multi-Tenant User & Organization Management
- Secure JWT authentication with `bcrypt` password hashing.
- Role-Based Access Control (**Owner**, **Admin**, **Analyst**, **Viewer**).
- Multi-workspace segregation and organization-level dataset isolation.

### 2. Multi-Format Data Ingestion
- Drag-and-drop ingestion for **CSV**, **Excel (.xlsx/.xls)**, and **JSON** datasets.
- Live external database snapshot connectors for **PostgreSQL** and **MySQL**.
- Automatic schema inference, semantic typing, and 50-row sample preview modal.
- **Immutable Raw Data Guarantee**: Original uploaded files are never altered without approval.

### 3. Intelligent Data Profiling & Quality Scoring
- Missing-value analysis, duplicate row detection, and IQR statistical outlier identification.
- Parametric distribution summaries (mean, median, std, quartiles, skewness).
- Significant Pearson correlation analysis across numeric features.
- **0–100 Data Quality Score & Letter Grades (A–F)** with severity-ranked cleaning recommendations.

### 4. Natural Language to Safe SQL Execution
- Translates business inquiries into DuckDB SQL queries.
- **AST Parsing & Validation via `sqlglot`**: Rejects destructive DDL/DML (`DROP`, `DELETE`, `ALTER`, `UPDATE`, `INSERT`, `CREATE`, `TRUNCATE`).
- Table access controls, 50,000 maximum query rows, and 15-second query timeouts.

### 5. Advanced Analytics & ML Engine
- **Descriptive Statistics**: Distribution summary table across all numeric columns.
- **Trend Forecasting**: Linear regression with R², Mean Absolute Error (MAE), slope, and multi-period projections.
- **Multivariate Anomaly Detection**: Scikit-learn `IsolationForest` flagging outlier rows with severity scoring.
- **Segmentation**: `KMeans` clustering with Silhouette Score evaluation and segment profiles.

### 6. Evidence-Based AI Answers
Every investigation answer includes:
1. **Answer Summary & Narrative**
2. **Supporting Mathematical Calculations**
3. **AST-Validated DuckDB SQL Query & Sample Result Rows**
4. **Interactive Chart (Bar, Line, Area, Pie) + Raw Data Table Toggle**
5. **Dataset References, Assumptions & Limitations**
6. **Empirical Confidence Score (0–100%)**

### 7. Executive Report Generation
- Downloadable corporate **PDF Reports** (ReportLab) with findings, methodology, and recommendations.
- Multi-tab **Excel Workbooks (.xlsx)** (OpenPyXL) and one-click **CSV** exports.

---

## 🏗️ Multi-Agent LangGraph Architecture

```mermaid
flowchart TD
    UI[Pure HTML5 / CSS3 / Vanilla JS Frontend] -->|REST API + JWT| API[Python FastAPI Backend]
    API --> Coordinator[LangGraph Supervisor]
    Coordinator --> AgentA[1. Data Understanding Agent]
    AgentA --> AgentB[2. SQL Agent]
    AgentB --> AST[sqlglot AST Validator]
    AST --> DuckDB[(DuckDB In-Memory OLAP)]
    DuckDB --> AgentC[3. Statistics Agent]
    AgentC --> AgentD[4. Machine Learning Agent]
    AgentD --> AgentE[5. Investigation Agent]
    AgentE --> AgentF[6. Visualization Agent]
    AgentF --> AgentG[7. Reporting Agent]
    AgentG --> Answer([Evidence Card + Charts + PDF/Excel Report])

    classDef agent fill:#4F46E5,stroke:#312E81,stroke-width:2px,color:#fff;
    classDef engine fill:#059669,stroke:#065F46,stroke-width:2px,color:#fff;
    class AgentA,AgentB,AgentC,AgentD,AgentE,AgentF,AgentG agent;
    class AST,DuckDB engine;
```

---

## 💻 12 Enterprise Application Pages

Server-rendered directly in **Python** via FastAPI + **Jinja2 HTML templates** (`backend/app/web/routes.py` & `frontend/templates/`), styled with `frontend/css/styles.css`, and enhanced with lightweight `frontend/js/main.js`:

| # | Page | Route & Template | Primary Capabilities |
|---|------|------------------|----------------------|
| 1 | **Landing Page** | `/` (`landing.html`) | Product showcase, architecture overview, workspace CTA |
| 2 | **Authentication** | `/auth` (`auth.html`) | Sign in, organization registration, role selector, demo admin fill |
| 3 | **Overview Dashboard** | `/dashboard` (`dashboard.html`) | System KPIs, active dataset overview, catalog switcher, quick prompts |
| 4 | **Dataset Management** | `/datasets` (`datasets.html`) | Drag-and-drop CSV/XLSX/JSON upload, PostgreSQL/MySQL connector, 50-row preview, delete |
| 5 | **Intelligent Profiling** | `/profiling` (`profiling.html`) | Quality scorecards (0–100, A–F), quality dimensions, cleaning advice, correlations |
| 6 | **AI Analyst Detective** | `/ai-analyst` (`ai_analyst.html`) | Conversational multi-agent workspace, 7-step reasoning pills, charts, SQL & evidence cards |
| 7 | **SQL Query Explorer** | `/sql-explorer` (`sql_explorer.html`) | Interactive DuckDB SQL editor, clickable schema columns, latency stats, CSV export |
| 8 | **Analytics Engine** | `/analytics` (`analytics.html`) | Descriptive stats, trend forecasting (R²/MAE), Isolation Forest anomalies, KMeans clustering |
| 9 | **Executive Reports** | `/reports` (`reports.html`) | Report builder linked to datasets/conversations with PDF, Excel, and CSV downloads |
| 10 | **Investigation History** | `/conversations` (`conversations.html`) | Dataset-filtered audit log of past investigations with one-click thread resume |
| 11 | **AI & System Config** | `/settings` (`settings.html`) | Switch Mock / OpenAI / Gemini providers, manage keys, view sandbox limits |
| 12 | **Organization & RBAC** | `/organization` (`organization.html`) | Workspace creation, member list, team invitations, and RBAC governance |

---

## ⚡ Quickstart & Local Development

### Prerequisites
- **Python 3.11+** (No Node.js required!)

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/shravan-03-coder/sherlockAi.git
cd sherlockAi

# Create virtual environment
python -m venv .venv

# Activate virtual environment
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# Linux/macOS:
source .venv/bin/activate

# Install Python dependencies
pip install --upgrade pip
pip install -r backend/requirements.txt
```

### 2. Run the Application (Single Command)

FastAPI serves both the **REST API** (`/api/v1/...`) and the **HTML/CSS/JS Frontend** (`/`):

```bash
python backend/run_server.py
```

Or on Windows, double-click **`start.bat`** / **`start-dev.bat`**.

Open **[http://127.0.0.1:8000](http://127.0.0.1:8000)** in your browser!
*(If port 8000 is in use, set `PORT=8010` before running `python backend/run_server.py`.)*

> **Default Admin Credentials (Auto-seeded on first launch):**
> - **Email:** `admin@sherlock.ai`
> - **Password:** `SherlockAdmin2026!`
>
> **Pre-loaded Sample Datasets:**
> 1. `enterprise_sales.csv` (Enterprise B2B Sales & Margins)
> 2. `saas_customer_churn.csv` (SaaS Customer Churn & Usage)
> 3. `financial_transactions.json` (High-Risk Financial Transactions)

---

## 🧪 Automated Test Suite

SHERLOCK AI includes 16 automated backend and static-frontend integration tests:

```bash
pytest backend/tests -v
```

```text
backend/tests/test_agents.py::test_langgraph_multi_agent_workflow PASSED
backend/tests/test_analytics.py::test_descriptive_statistics PASSED
backend/tests/test_analytics.py::test_anomaly_detection PASSED
backend/tests/test_analytics.py::test_trend_forecasting PASSED
backend/tests/test_analytics.py::test_clustering_segmentation PASSED
backend/tests/test_api_investigations_reports.py::test_api_datasets_and_preview PASSED
backend/tests/test_api_investigations_reports.py::test_api_investigation_and_reporting PASSED
backend/tests/test_auth.py::test_health_check PASSED
backend/tests/test_auth.py::test_user_registration_and_login PASSED
backend/tests/test_frontend_serving.py::test_pure_html_css_js_frontend_serving PASSED
backend/tests/test_ingestion_profiling.py::test_dataframe_ingestion_and_profiling PASSED
backend/tests/test_settings_org.py::test_system_settings_config PASSED
backend/tests/test_settings_org.py::test_organization_endpoints PASSED
backend/tests/test_sql_engine.py::test_sql_engine_registration_and_execution PASSED
backend/tests/test_sql_engine.py::test_sql_engine_blocks_ddl_and_dml PASSED
backend/tests/test_sql_engine.py::test_sql_engine_blocks_unauthorized_table PASSED
```

---

## 🛡️ Security & AST SQL Guardrails

1. **AST Parsing via `sqlglot`**: Inspects every SQL query AST before execution. Destructive statements (`DROP`, `ALTER`, `TRUNCATE`, `DELETE`, `UPDATE`, `INSERT`, `CREATE`, `GRANT`, `REVOKE`) are rejected.
2. **Dataset View Isolation**: Queries can only reference views bound to the authorized dataset.
3. **Resource Limits**: Hard cap of 50,000 rows per query and configurable execution timeouts.
4. **Immutable Source Storage**: Uploaded CSV/XLSX/JSON files are never modified in place.

---

## 🐳 Production Deployment

Refer to [`DEPLOYMENT.md`](./DEPLOYMENT.md) for Docker Compose and Ubuntu Nginx/systemd instructions:

```bash
docker-compose up -d --build
```

---

## 📜 License

MIT License — Built for autonomous enterprise data intelligence.
