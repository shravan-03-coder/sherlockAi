# SHERLOCK AI – Production Deployment Guide

This guide details the deployment of **SHERLOCK AI – Autonomous Enterprise Data Detective** in staging and production environments.

---

## 1. Architecture Overview

SHERLOCK AI is composed of three primary tiers:
1. **Frontend**: Pure HTML5 + CSS3 + Vanilla JavaScript SPA, served directly by FastAPI or Nginx.
2. **Backend**: FastAPI + SQLAlchemy + DuckDB OLAP + LangGraph 7-Agent Orchestration.
3. **Database & Storage**: PostgreSQL (system metadata, users, organizations, audit logs) + Local/S3 storage (dataset files, ReportLab PDF, and Excel reports).

---

## 2. Option A: Docker Compose Deployment (Recommended)

Docker Compose provides a complete, isolated environment including PostgreSQL 15, Redis 7, Backend, and Frontend Nginx proxy.

### Step 1: Clone and Configure Environment

```bash
git clone https://github.com/your-org/sherlock-ai.git
cd sherlock-ai

# Copy environment template
cp .env.example .env

# Edit .env with your production credentials
nano .env
```

Ensure you set:
- `SECRET_KEY`: A strong 64-character hex string.
- `DATABASE_URL`: Set to the Postgres container or an external RDS instance.
- `LLM_PROVIDER`: Set to `openai`, `gemini`, or `mock` (for zero-cost local execution).
- `OPENAI_API_KEY` or `GEMINI_API_KEY` if using cloud providers.

### Step 2: Build and Launch Containers

```bash
docker-compose up -d --build
```

### Step 3: Verify Container Health

```bash
docker-compose ps
```

All 4 services (`sherlock-postgres`, `sherlock-redis`, `sherlock-backend`, `sherlock-frontend`) should display state `Up` and `healthy`.

### Step 4: Access Application

- **Web Dashboard**: `http://<your-server-ip>/`
- **Backend API Docs**: `http://<your-server-ip>/api/docs`
- **Health Check**: `http://<your-server-ip>/api/health`

**Default Admin Credentials (Auto-seeded on first launch):**
- **Email:** `admin@sherlock.ai`
- **Password:** `SherlockAdmin2026!`

*(Immediately change this password in the Organization / User settings upon initial login.)*

---

## 3. Option B: Bare Metal / Linux VM Deployment (Ubuntu 22.04 / 24.04)

### Prerequisites

```bash
sudo apt update && sudo apt install -y python3-pip python3-venv nodejs npm nginx postgresql redis-server git curl
```

### Backend Setup

```bash
cd /opt/sherlock-ai
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r backend/requirements.txt

# Run migrations and auto-seed default org & datasets
export PYTHONPATH=/opt/sherlock-ai/backend
python -m backend.app.main
```

### Systemd Service Configuration (`/etc/systemd/system/sherlock-backend.service`)

```ini
[Unit]
Description=SHERLOCK AI Backend Service
After=network.target postgresql.service redis.service

[Service]
User=www-data
Group=www-data
WorkingDirectory=/opt/sherlock-ai/backend
Environment="PATH=/opt/sherlock-ai/.venv/bin"
EnvironmentFile=/opt/sherlock-ai/.env
ExecStart=/opt/sherlock-ai/.venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 4

Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Enable and start:
```bash
sudo systemctl daemon-reload
sudo systemctl enable --now sherlock-backend
sudo systemctl status sherlock-backend
```

### Frontend & Nginx Setup

No Node.js build step is required! Copy the static HTML, CSS, and JavaScript assets directly to the Nginx web root:

```bash
sudo mkdir -p /var/www/sherlock
sudo cp -r /opt/sherlock-ai/frontend/* /var/www/sherlock/
```

### Nginx Configuration (`/etc/nginx/sites-available/sherlock.conf`)

```nginx
server {
    listen 80;
    server_name your-sherlock-domain.com;

    root /var/www/sherlock;
    index index.html;

    client_max_body_size 100M;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://127.0.0.1:8000/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }

    location /reports/ {
        proxy_pass http://127.0.0.1:8000/reports/;
        proxy_set_header Host $host;
    }
}
```

Enable site and restart Nginx:
```bash
sudo ln -s /etc/nginx/sites-available/sherlock.conf /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

---

## 4. Production Security Checklist

1. **HTTPS / TLS Configuration**: Install Certbot and enable SSL:
   ```bash
   sudo certbot --nginx -d your-sherlock-domain.com
   ```
2. **Database Permissions**: Use a dedicated PostgreSQL user with restricted permissions for the application, not the `postgres` superuser.
3. **AST SQL Sandbox**: Verify in settings that `MAX_QUERY_ROWS` is set to 50,000 and `QUERY_TIMEOUT_SECONDS` is set to 30.
4. **Data Isolation**: Tenant organizations are segregated at the database query level with mandatory `organization_id` filters in all API endpoints.

---

## 5. Backup & Recovery Strategy

- **PostgreSQL Database**:
  ```bash
  # Daily automated backup cron
  pg_dump -U sherlock -h localhost sherlock_db | gzip > /backups/sherlock_db_$(date +\%Y\%m\%d).sql.gz
  ```
- **Dataset Storage**:
  Backup the `/storage/uploads` and `/storage/reports` directories to AWS S3 or Google Cloud Storage using `rclone` or `aws s3 sync`.
