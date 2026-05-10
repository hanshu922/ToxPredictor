# toxHckFdr

## Run the full stack (recommended)

Requires [Docker](https://docs.docker.com/get-docker/) with Compose v2.

From the repository root:

```bash
docker compose up --build
```

Or:

```bash
make
```

Or (if you use npm at the repo root):

```bash
npm start
```

Then open **http://localhost:5173** (Vite dev server). The API is available at **http://localhost:8080** (and proxied as `/api` from the dev server).

First startup can take several minutes while images build and `npm ci` runs in the frontend container.

### What starts

| Service        | Role                                      | Port (host) |
|----------------|-------------------------------------------|-------------|
| `postgres`     | PostgreSQL (host **5433** → container 5432) | 5433        |
| `redis`        | Redis Streams + Pub/Sub                   | 6379        |
| `app`          | Go API (`POST /api/predict`, etc.)        | 8080        |
| `python-worker`| ML inference worker                     | —           |
| `frontend`     | React + Vite dev                          | 5173        |

Stop with `Ctrl+C` or `docker compose down`. Remove DB volume with `docker compose down -v` if you need a clean database.

## Run without Docker (advanced)

1. Start PostgreSQL and Redis locally (or point env at cloud URLs).
2. Copy `backend/.env.example` to `backend/.env` and adjust.
3. `cd backend && go run .`
4. `cd backend/python-worker && python worker.py` (with a venv and `pip install -r requirements.txt`).
5. `cd frontend && npm install && npm run dev`
