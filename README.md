# SHERLOCK AI – Autonomous Enterprise Data Detective

<div align="center">

![SHERLOCK AI Banner](https://img.shields.io/badge/SHERLOCK%20AI-Autonomous%20Data%20Detective-6366F1?style=for-the-badge&logo=openai&logoColor=white)
<br/>
[![Python 3.11+](https://img.shields.io/badge/python-3.11+-3776AB.svg?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688.svg?style=flat-square&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![LangGraph](https://img.shields.io/badge/LangGraph-Multi--Agent-FF6F00.svg?style=flat-square)](https://langchain-ai.github.io/langgraph/)
[![DuckDB](https://img.shields.io/badge/DuckDB-In--Memory%20OLAP-FFF000.svg?style=flat-square&logo=duckdb&logoColor=black)](https://duckdb.org)
[![React 18](https://img.shields.io/badge/React-18.3-61DAFB.svg?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178C6.svg?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC.svg?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg?style=flat-square)](https://opensource.org/licenses/MIT)

**An autonomous AI-powered analytics platform where enterprise users upload CSV, Excel, and JSON datasets or connect live SQL databases and investigate complex business questions with evidence-based reasoning.**

[Features](#-key-features) • [Architecture](#-multi-agent-langgraph-architecture) • [Quickstart](#-quickstart--local-development) • [Application Pages](#-application-pages) • [Security & AST Sandbox](#-security--ast-sql-guardrails) • [Deployment](#-production-deployment)

</div>

---

## 🔍 The Sherlock AI Difference

Traditional BI tools require teams of data engineers to model data, write SQL queries, and construct brittle dashboards. Generic chatbots, on the other hand, produce hallucinations, cannot run verified statistical computations, and leak sensitive credentials.

**SHERLOCK AI** bridges this gap:
- **Zero Hallucination Guarantee**: Every insight is backed by verified AST-parsed DuckDB SQL execution, mathematical NumPy/Scikit-learn algorithms, and empirical evidence cards.
- **7-Agent LangGraph StateGraph Workflow**: Specialized autonomous agents collaborate in an explicit directed state machine with validated handoffs, timeouts, and error recovery.
- **Deterministic Offline Mode**: Comes equipped with a local analytical engine that generates AST SQL and statistical calculations without requiring paid third-party LLM API keys.

---

## 🚀 Key Features

### 1. Multi-Tenant User & Organization Management
- Secure JWT-based authentication with bcrypt password hashing.
- Role-Based Access Control (**Owner**, **Admin**, **Analyst**, **Viewer**).
- Multi-workspace segregation and dataset-level isolation.

### 2. Multi-Format Data Ingestion
- Ingest **CSV**, **Excel (.xlsx)**, and **JSON** datasets with automatic MIME validation.
- Live database connections for **PostgreSQL** and **MySQL**.
- Real-time schema inference, data type detection, and sample preview.
- **Immutable Raw Data Guarantee**: Original uploaded data files are never overwritten or altered.

### 3. Intelligent Data Profiling & Quality Scoring
- Automated null value detection, duplicate detection, and IQR statistical outlier identification.
- Parametric distribution analysis (mean, std, quartiles, skewness).
- Full Pearson correlation matrix calculation.
- Proprietary **0–100 Data Quality Scoring Algorithm** with Letter Grades (A through F).
- Actionable cleaning recommendations categorized by severity.

### 4. Natural Language to Safe SQL Execution
- Natural-language question translation to DuckDB SQL dialect.
- **AST Parsing & Validation via `sqlglot`**: Prohibits DDL/DML statements (`DROP`, `DELETE`, `ALTER`, `UPDATE`, `INSERT`).
- Table access verification ensures queries only touch authorized dataset views.
- Hard limits: 50,000 maximum query rows and 30-second execution timeouts.

### 5. Advanced Analytics Engine
- **Descriptive Statistics**: Summary metrics, percentiles, and categorical frequency tables.
- **Trend Forecasting**: Linear regression modeling with R² score, Mean Absolute Error (MAE), and future trajectory horizons.
- **Multivariate Anomaly Detection**: Unsupervised Scikit-learn Isolation Forest algorithm identifying outliers across multidimensional feature space.
- **Customer & Entity Segmentation**: K-Means clustering with Silhouette Score evaluation.

### 6. Evidence-Based Answers
Every analytical answer rendered by the AI Detective contains:
1. **Executive Answer Summary**
2. **Mathematical Supporting Calculations** (exact formulas and metrics)
3. **AST-Validated DuckDB SQL Query**
4. **Interactive Data Visualization** (Recharts Line, Bar, Pie, Scatter, Area)
5. **Dataset References & Table Slices**
6. **Explicit Assumptions & Limitations**
7. **Empirical Confidence Score (0–100%)**

### 7. Executive Report Generation
- Downloadable corporate **PDF Executive Reports** styled with ReportLab (Key Findings, Charts, Methodology, Recommendations).
- Multi-tab **Excel Workbooks (.xlsx)** with OpenPyXL containing raw data, column summaries, and quality metrics.

---

## 🏗️ Multi-Agent LangGraph Architecture

```mermaid
flowchart TD
    User([User Question]) --> Coordinator[Coordinator & Supervisor]
    Coordinator --> AgentA[1. Data Understanding Agent]
    AgentA --> AgentB[2. SQL Agent]
    AgentB --> AST[Safe AST SQL Engine]
    AST --> DuckDB[(DuckDB Columnar In-Memory)]
    DuckDB --> AgentC[3. Statistics Agent]
    AgentC --> AgentD[4. Machine Learning Agent]
    AgentD --> AgentE[5. Investigation Agent]
    AgentE --> AgentF[6. Visualization Agent]
    AgentF --> AgentG[7. Reporting Agent]
    AgentG --> Answer([Evidence-Backed Answer & Report])

    classDef agent fill:#4F46E5,stroke:#312E81,stroke-width:2px,color:#fff;
    classDef engine fill:#059669,stroke:#065F46,stroke-width:2px,color:#fff;
    class AgentA,AgentB,AgentC,AgentD,AgentE,AgentF,AgentG agent;
    class AST,DuckDB engine;
```

### Specialized Agents:
1. **Data Understanding Agent**: Inspects dataset schemas, column semantics, and foreign relationships.
2. **SQL Agent**: Formulates dialect-correct DuckDB SQL queries without mutating state.
3. **Statistics Agent**: Computes hypothesis tests, group aggregations, and variance distributions.
4. **Machine Learning Agent**: Triggers Isolation Forest anomalies, K-Means clustering, and trend forecasting.
5. **Investigation Agent**: Cross-correlates metrics, resolves root causes, and identifies evidence.
6. **Visualization Agent**: Generates declarative Recharts visual specifications (Bar, Line, Area, Pie).
7. **Reporting Agent**: Synthesizes corporate executive summaries, caveats, and business recommendations.

---

## 💻 12 Enterprise Application Pages

| # | Page | Path | Primary Purpose |
|---|------|------|-----------------|
| 1 | **Landing Page** | `/` | Hero presentation, feature breakdown, interactive architecture walkthrough |
| 2 | **Authentication** | `/auth` | Secure sign in, multi-tenant registration, and demo credential pre-fill |
| 3 | **Overview Dashboard** | `/dashboard` | System health, quick KPIs, dataset cards, and instant question prompts |
| 4 | **Dataset Management** | `/datasets` | Drag-and-drop CSV/XLSX/JSON upload, database connections, and table previews |
| 5 | **Dataset Profiling** | `/profiling` | Quality scorecards (0-100), outlier breakdown, and correlation heatmaps |
| 6 | **AI Analyst Detective** | `/ai-analyst` | Conversational investigation workspace with live agent reasoning steps & evidence cards |
| 7 | **SQL Query Explorer** | `/sql-explorer` | Interactive DuckDB SQL IDE with column insertion, execution timing, and CSV export |
| 8 | **Analytics Engine** | `/analytics` | Dedicated tabs for Descriptive Stats, Trend Forecasting, Anomalies, and Clustering |
| 9 | **Executive Reports** | `/reports` | One-click corporate PDF and Excel generation with downloadable links |
| 10 | **Investigation History** | `/conversations`| Full audit log of past inquiries, questions, and analytical conclusions |
| 11 | **AI & System Config** | `/settings` | LLM engine selection (Mock vs OpenAI vs Gemini), API keys, and sandbox limits |
| 12 | **Organization & RBAC** | `/organization` | Workspace segregation, team member invitations, and role management |

---

## ⚡ Quickstart & Local Development

### Prerequisites
- **Python 3.11+**
- **Node.js 18+** & **npm**

### 1. Clone & Set Up Backend

```bash
git clone https://github.com/your-org/sherlock-ai.git
cd sherlock-ai

# Create virtual environment
python -m venv .venv

# Activate virtual environment
# Windows:
.\.venv\Scripts\activate
# Linux/macOS:
source .venv/bin/activate

# Install backend dependencies
pip install --upgrade pip
pip install -r backend/requirements.txt
```

### 2. Launch Backend Server

```bash
$env:PYTHONPATH="backend" # Windows PowerShell
# or export PYTHONPATH=backend (Linux/macOS)

uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

> **Note:** On the first launch, the server automatically initializes `sherlock.db`, seeds the default organization, creates the primary administrator (`admin@sherlock.ai` / `SherlockAdmin2026!`), and loads 3 real demonstration datasets:
> 1. `enterprise_sales.csv` (B2B Multi-Region Sales & Margins)
> 2. `saas_customer_churn.csv` (SaaS Subscription Churn & LTV)
> 3. `financial_transactions.json` (Audited Banking Transactions & Fraud Flags)

### 3. Launch Frontend Development Server

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 🧪 Automated Test Suite

SHERLOCK AI features 15 comprehensive automated backend tests covering authentication, SQL sandbox isolation, AST validation, data profiling, analytics, and multi-agent LangGraph workflows.

```bash
# Run pytest with full verbosity
.\.venv\Scripts\pytest backend\tests -v
```

**Verified Test Results (15/15 Passing):**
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
backend/tests/test_ingestion_profiling.py::test_dataframe_ingestion_and_profiling PASSED
backend/tests/test_settings_org.py::test_system_settings_config PASSED
backend/tests/test_settings_org.py::test_organization_endpoints PASSED
backend/tests/test_sql_engine.py::test_sql_engine_registration_and_execution PASSED
backend/tests/test_sql_engine.py::test_sql_engine_blocks_ddl_and_dml PASSED
backend/tests/test_sql_engine.py::test_sql_engine_blocks_unauthorized_table PASSED
```

To verify the frontend TypeScript and production bundle:
```bash
cd frontend
npm run build
```

---

## 🛡️ Security & AST SQL Guardrails

1. **AST Parsing via `sqlglot`**: Prohibits DDL and DML statements before passing them to the execution engine. Any query containing `DROP`, `ALTER`, `TRUNCATE`, `DELETE`, `UPDATE`, `INSERT`, `GRANT`, `REVOKE`, or `CREATE` is rejected immediately.
2. **Tenant Table Isolation**: SQL queries can only access views registered for that organization's active dataset. Cross-tenant reads are blocked at the AST level.
3. **Execution Sandbox**: Hard ceiling of 50,000 rows returned per query and a 30-second execution timeout prevents resource exhaustion.
4. **Data Immutability**: All original uploaded CSV, XLSX, and JSON files are stored in read-only volumes. Cleaning recommendations are reported as actionable metadata and never modify original source files without explicit confirmation.

---

## 🐳 Production Deployment

Refer to [`DEPLOYMENT.md`](./DEPLOYMENT.md) for full instructions.

### Turnkey Docker Compose:
```bash
docker-compose up -d --build
```
This orchestrates:
- **`sherlock-postgres`**: PostgreSQL 15 metadata store.
- **`sherlock-redis`**: Redis 7 cache.
- **`sherlock-backend`**: FastAPI & LangGraph multi-agent engine on port 8000.
- **`sherlock-frontend`**: Production Nginx server on port 80.

---

## 📜 License

Distributed under the MIT License. Built for enterprise autonomous data intelligence.
