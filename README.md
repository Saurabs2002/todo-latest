# Daylight Todo

A three-tier todo app with a React + Vite frontend, Flask REST API, and PostgreSQL database.

## Docker Compose

Build and run all containers:

```sh
docker compose up --build
```

Open [http://localhost:8080](http://localhost:8080). The backend is available at [http://localhost:5001](http://localhost:5001). PostgreSQL is accessible only inside the Compose network.

Stop the containers:

```sh
docker compose down
```

Remove the PostgreSQL data volume too:

```sh
docker compose down -v
```

## Docker images

The Docker setup provides separate images for the application services:

| Service | Docker context | Compose image name |
| --- | --- | --- |
| React frontend | `./frontend` | `todo-frontend:latest` |
| Flask backend | `./backend` | `todo-backend:latest` |
| PostgreSQL | `./postgres` | `todo-postgres:latest` |

Build the application images directly:

```sh
docker build -t todo-latest-frontend:latest ./frontend
docker build -t todo-latest-backend:latest ./backend
```

The Docker Compose setup uses the `todo-frontend`, `todo-backend`, and `todo-postgres` names. To run the equivalent published Docker Hub images, configure the registry credentials described below and update the Compose or deployment configuration with:

- `todo-latest-frontend:latest`
- `todo-latest-backend:latest`

## GitHub Actions and Docker Hub

The CI pipeline runs on pushes to the `main` branch in [.github/workflows/CI.yml](.github/workflows/CI.yml). It calls the reusable workflow [.github/workflows/push-dockerhub.yml](.github/workflows/push-dockerhub.yml), which builds and pushes the frontend and backend images to Docker Hub with the `latest` tag.

Configure these values in the GitHub repository before running the DockerHub workflow:

| Setting | GitHub location | Purpose |
| --- | --- | --- |
| `DOCKERHUB_USERNAME` | Repository variable | Docker Hub account name and image namespace |
| `DOCKERHUB_TOKEN` | Repository secret | Docker Hub access token used for login |

The published image names are:

```text
<DOCKERHUB_USERNAME>/todo-latest-frontend:latest
<DOCKERHUB_USERNAME>/todo-latest-backend:latest
```

The DockerHub workflow is a reusable workflow (`workflow_call`) and does not run by itself. It is invoked by the main CI workflow with inherited secrets. Only the frontend and backend images are published; PostgreSQL continues to use the official `postgres:16-alpine` image with the project's initialization scripts.

## Requirements

- Python 3.10+
- Node.js 20+
- PostgreSQL 14+

## 1. Create a local PostgreSQL database

Open `psql` as a PostgreSQL administrator and run:

```sql
CREATE USER todo WITH PASSWORD 'todo';
CREATE DATABASE todos OWNER todo;
```

For example, on Linux:

```sh
sudo -u postgres psql
```

If you already have a PostgreSQL user/database, set `DATABASE_URL` in the API terminal to match your local credentials instead of creating these defaults.

## 2. Start the Flask API

From the project directory:

```sh
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python3 app.py
```

The API starts at [http://localhost:5000](http://localhost:5000) and creates the `todos` table on startup. To use different database credentials, set `DATABASE_URL` before `python3 app.py`, for example:

```sh
export DATABASE_URL='postgresql+psycopg://myuser:mypassword@localhost:5432/mydatabase'
```

On Windows PowerShell, activate the environment with `.venv\Scripts\Activate.ps1` and set the variable with `$env:DATABASE_URL = "postgresql+psycopg://..."`.

## 3. Start the React frontend

In a second terminal, from the project directory:

```sh
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173). Vite proxies `/api` requests to the Flask API on port 5000.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/health` | Check API and database connectivity |
| GET | `/api/todos` | List todos |
| POST | `/api/todos` | Create a todo with `{ "title": "..." }` |
| PATCH | `/api/todos/:id` | Update a todo title and/or completion state |
| DELETE | `/api/todos/:id` | Delete a todo |
