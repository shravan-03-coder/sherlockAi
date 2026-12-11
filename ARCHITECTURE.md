# SHERLOCK AI: Architecture & System Design Document
**Autonomous Enterprise Data Detective**

---

## 1. System Overview

SHERLOCK AI is an autonomous, enterprise-grade data analytics SaaS platform. It enables organizations to upload structured datasets (CSV, Excel, JSON) or connect relational databases (PostgreSQL, MySQL), automatically profiles the data for quality and integrity, and allows business stakeholders and analysts to investigate complex business questions through natural language.

The platform is designed with an **evidence-based philosophy**: every analytical claim is substantiated by exact queries, mathematical calculations, dataset references, confidence scores, and limitations. Hallucination or fabricated metrics are strictly eliminated through a deterministic execution layer governed by a multi-agent AI system.

```
+-----------------------------------------------------------------------------------+
|                               SHERLOCK AI FRONTEND                                |
|  Pure HTML5 + CSS3 (Light/Dark Theme) + Vanilla ES6+ JavaScript + Chart.js        |
|  12 Enterprise Pages (Dashboard, Profiling, Workspace, SQL Explorer, Reports...)   |
+-----------------------------------------------------------------------------------+
                                         │  HTTPS / REST / WebSocket / SSE
                                         ▼
+-----------------------------------------------------------------------------------+
|                               FASTAPI BACKEND CORE                                |
|  - JWT Authentication, RBAC (Owner, Admin, Analyst, Viewer), Workspace Isolation  |
|  - Dataset ACL & Rate Limiting                                                    |
|  - Async Task Execution (FastAPI BackgroundTasks / Celery-ready)                  |
+-----------------------------------------------------------------------------------+
        │                          │                               │
        ▼                          ▼                               ▼
+-----------------+      +---------------------+         +---------------------+
| DATA INGESTION  |      |  SAFE ANALYTICS     |         | LANGGRAPH MULTI-    |
| & PROFILING     |      |  & SQL ENGINE       |         | AGENT WORKFLOW      |
| - CSV/XLSX/JSON |      | - DuckDB & SQLite   |         | 1. Data Understanding|
| - PG / MySQL    |      | - SQLGlot AST Check |         | 2. SQL Agent        |
| - Quality Score |      | - IsolationForest   |         | 3. Statistics Agent |
| - Data Dict     |      | - Trend/Forecasting |         | 4. ML Agent         |
| - Outlier/Nulls |      | - Read-Only Limits  |         | 5. Investigation    |
+-----------------+      +---------------------+         | 6. Visualization    |
        │                          │                     | 7. Reporting Agent  |
        ▼                          ▼                     +---------------------+
+----------------------------------------------+                   │
| STORAGE & DATABASE LAYER                     |                   ▼
| - System Metadata: SQLite / PostgreSQL       |         +---------------------+
| - Dataset Files: Local / S3-compatible Blob  |         | LLM ABSTRACTION     |
| - In-Memory Analytical Store: DuckDB         |         | - OpenAI / Anthropic|
+----------------------------------------------+         | - Local Mock Engine |
                                                         +---------------------+
```

---

## 2. Multi-Agent AI Architecture (LangGraph)

The reasoning engine utilizes a stateful graph where specialized agents perform distinct cognitive tasks:

```mermaid
graph TD
    UserQuery([User Natural Language Question]) --> SupervisorNode[Agent Supervisor / Router]
    
    SupervisorNode --> DUA[Data Understanding Agent]
    DUA -->|Schema & Metadata Verified| DecisionRouter{Needs SQL or Pure Stats/ML?}
    
    DecisionRouter -->|Data Retrieval Needed| SQLA[SQL Agent]
    SQLA --> SQLValidator[SQL AST Validator & Sandbox]
    SQLValidator -->|Query Execution| DuckDB[(Analytical Engine)]
    DuckDB --> StatsA[Statistics Agent]
    
    DecisionRouter -->|Direct Analysis| StatsA
    
    StatsA -->|Anomaly/Forecast Required| MLA[Machine Learning Agent]
    StatsA -->|Descriptive Sufficient| InvA[Investigation Agent]
    MLA --> InvA
    
    InvA -->|Synthesizes Evidence & Logic| VizA[Visualization Agent]
    VizA -->|Selects & Specs Chart Types| RepA[Reporting Agent]
    RepA --> FinalResponse([Evidence-Based Answer + Visuals + Exportable Report])
```

### Agent Roles:
1. **Data Understanding Agent**: Resolves natural language entities to dataset column names, data types, value distributions, and joins.
2. **SQL Agent**: Generates ANSI/DuckDB-compliant analytical SQL queries with aggregate metrics, window functions, and filters.
3. **Statistics Agent**: Computes summary statistics (mean, median, standard deviation, IQR, z-scores, p-values, t-tests, Pearson/Spearman correlations). Never invents values.
4. **Machine Learning Agent**: Executes deterministic Scikit-Learn models (IsolationForest for anomaly detection, Linear/Ridge/Polynomial Regression & exponential smoothing for forecasting, KMeans for segmentation).
5. **Investigation Agent**: Assembles observations, evaluates causal hypothesis candidates, and formulates conclusions with confidence ratings and limitations.
6. **Visualization Agent**: Evaluates data shape and intent to generate exact Recharts-compatible specifications (line, bar, scatter, pie, heatmap).
7. **Reporting Agent**: Formats the investigation into an executive report format, structuring actionable business recommendations and preparing exportable data.

---

## 3. Security & Safety Model

1. **SQL Injection Defense**:
   - Queries parsed and validated using `sqlglot`.
   - Disallow destructive keywords (`DROP`, `DELETE`, `UPDATE`, `INSERT`, `ALTER`, `TRUNCATE`, `EXEC`, `CREATE`).
   - Read-only database session configuration.
   - Enforce dataset table isolation (queries can only access tables mapped to authorized datasets in the user's workspace).
   - Enforce strict query row limits (e.g., maximum 50,000 rows returned) and query timeout (5.0s default).

2. **Access Control (RBAC)**:
   - **Owner**: Full workspace, billing, user management, and dataset permissions.
   - **Admin**: User invitations, workspace settings, dataset management.
   - **Analyst**: Upload datasets, run queries, AI investigations, create reports.
   - **Viewer**: Read-only access to datasets, dashboards, and generated reports.

3. **Data Privacy**:
   - Original raw files are stored in an immutable state and never modified in place.
   - Tenant isolation: each organization/workspace has isolated dataset directories and metadata partitions.
   - Sensitive database connection strings (PostgreSQL/MySQL credentials) are encrypted at rest using Fernet symmetric encryption.
   - API keys are retrieved from environment variables and never logged or exposed in client responses.

---

## 4. Technology Stack Specification

- **Backend**:
  - Python 3.11+ / 3.13
  - **FastAPI**: Modern, high-performance async REST API.
  - **SQLAlchemy 2.0**: ORM for metadata storage (SQLite for local ease, PostgreSQL for production).
  - **DuckDB**: Blazing fast in-process OLAP engine for querying Parquet/CSV/Excel/JSON files with standard SQL.
  - **Pandas / NumPy / Scikit-learn**: Data cleaning, profiling, statistical tests, ML forecasting and anomaly detection.
  - **LangGraph & LangChain Core**: Declarative state graph agent framework.
  - **ReportLab / OpenPyXL**: PDF and Excel report generation.
  - **Pytest**: Automated test suite.

- **Frontend**:
  - **HTML5**: Semantic single-page application shell (`frontend/index.html`).
  - **CSS3**: Enterprise design system with CSS custom properties and responsive Light/Dark mode (`frontend/css/styles.css`).
  - **Vanilla JavaScript (ES6+ Modules)**: Modular 12-page client application (`frontend/js/`) using native `fetch` API and zero build steps.
  - **Chart.js (with pure HTML5 Canvas fallback)**: Interactive Bar, Line, Area, Pie, and Scatter charts with data table toggling.
  - **Inline SVG Iconography**: Zero external icon dependency (`frontend/js/icons.js`).

- **Deployment**:
  - Docker multi-stage builds.
  - Docker Compose for multi-container local and staging environments.
  - GitHub Actions CI for automated linting, test suites, and container build checks.
