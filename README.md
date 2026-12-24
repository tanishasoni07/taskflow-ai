# TaskFlow AI — Cloud-Native Task Management Platform

TaskFlow AI is a full-stack task and project management application transformed into a cloud-native DevOps project, featuring multi-stage Docker builds, Docker Compose orchestration, a GitHub Actions CI pipeline, and a Kubernetes deployment on Minikube with persistent MySQL storage and Horizontal Pod Autoscaling (HPA).

## Live Demo

- [Live Demo – TaskFlow AI](https://taskflow-ai-eight-iota.vercel.app/)

**Repository:** [https://github.com/tanishasoni07/taskflow-ai](https://github.com/tanishasoni07/taskflow-ai)
**Live Website:** [https://taskflow-ai-eight-iota.vercel.app/](https://taskflow-ai-eight-iota.vercel.app/)

---

## 1. Technology Stack

| Category | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, JavaScript, Nginx |
| **Backend** | Java 21, Spring Boot 4.1.2, Spring Data JPA, REST APIs, Maven |
| **Database** | MySQL 8.0, Persistent Storage (`mysql_data` / Kubernetes `PersistentVolumeClaim`) |
| **DevOps & Cloud-Native** | Docker, Docker Compose, Kubernetes, Minikube, Terraform (Docker provider), GitHub Actions, Prometheus, Grafana, Spring Boot Actuator, Linux (WSL2), Git |

---

## 2. Architecture

### Kubernetes Runtime Architecture (`taskflow` namespace)

```mermaid
flowchart LR
    User["User Browser"] -->|"HTTP :30080 (NodePort)"| FE["Frontend Pod<br/>React 19 + Nginx"]
    FE -->|"/api/* Reverse Proxy<br/>(http://backend:8080/api/)"| BE["Backend Pod(s)<br/>Spring Boot 4.1.2 (Java 21)<br/>HPA: 1-3 replicas @ 70% CPU"]
    BE -->|"JDBC :3306<br/>(mysql:3306/taskflow_ai)"| DB["MySQL 8.0 Pod<br/>(1 replica)"]
    DB -->|"Mounted at /var/lib/mysql"| PVC[("PersistentVolumeClaim<br/>mysql-pvc (1Gi)")]
```

### GitHub Actions CI Pipeline (`.github/workflows/ci.yml`)

```mermaid
flowchart LR
    Trigger["Push / PR to main"] --> FE_CI["Frontend CI<br/>npm ci · oxlint · vite build"]
    Trigger --> BE_CI["Backend CI<br/>MySQL 8 Service · ./mvnw test · ./mvnw package"]
    FE_CI --> Docker_CI["Docker Build Validation<br/>Buildx: backend & frontend images (push: false)"]
    BE_CI --> Docker_CI
```

---

## 3. DevOps Implementation

### Docker & Docker Compose
- **Multi-stage Frontend Build (`taskflow-ai/Dockerfile`)**: Builds the React + Vite production bundle in `node:22-alpine` with `VITE_API_BASE_URL=/api`, then serves static files via `nginx:1.27-alpine` with `/api/` reverse-proxied to `backend:8080` (`proxy_set_header Origin ""` to prevent CORS rejections across dynamic local ports).
- **Multi-stage Backend Build (`backend/Dockerfile`)**: Compiles and packages the Spring Boot JAR using `./mvnw` in `eclipse-temurin:21-jdk-alpine`, then runs it in `eclipse-temurin:21-jre-alpine` as a non-root `spring` user.
- **Docker Compose (`docker-compose.yml`)**: Orchestrates `db` (MySQL 8.0 with `mysqladmin ping` healthcheck and `mysql_data` volume), `backend` (waits for `db` healthcheck), and `frontend` (port `3000:80`) on a dedicated `taskflow_net` bridge network.

### CI Pipeline (`.github/workflows/ci.yml`)
Runs automatically on `push` and `pull_request` to `main`:
1. **Frontend CI**: Sets up Node.js 22 with npm caching, runs `npm ci`, `npm run lint` (`oxlint`), and `npm run build` (`vite build`).
2. **Backend CI**: Starts a temporary MySQL 8.0 service container with a healthcheck, sets up Java 21 (Temurin) with Maven caching, runs `./mvnw test -B`, and packages the JAR (`./mvnw package -DskipTests -B`).
3. **Docker Build Validation**: Runs after both jobs pass, using Docker Buildx to validate both Dockerfiles (`push: false`).

### Kubernetes Deployment (`k8s/`)
All resources are isolated in the `taskflow` namespace:
- **MySQL**: `mysql-secret.yaml` (credentials), `mysql-pvc.yaml` (`1Gi` `ReadWriteOnce`), `mysql-deployment.yaml` (`mysqladmin ping` readiness/liveness probes, `250m`–`500m` CPU, `512Mi`–`1Gi` memory), and `mysql-service.yaml` (`ClusterIP` on `3306`).
- **Backend**: `backend-deployment.yaml` (`/api/hello` readiness/liveness probes, `250m`–`500m` CPU, `512Mi`–`1Gi` memory) and `backend-service.yaml` (`ClusterIP` on `8080`).
- **Frontend**: `frontend-deployment.yaml` (`/` readiness/liveness probes, `100m`–`250m` CPU, `128Mi`–`256Mi` memory) and `frontend-service.yaml` (`NodePort` `80:30080`).

### Database Persistence Test
Verified by restarting the MySQL pod (`kubectl rollout restart deployment/mysql -n taskflow`):
- `mysql-pvc` remained `Bound`.
- A new MySQL pod (`mysql-75b4688c7f-gq7qn`) replaced the previous pod.
- All **3 projects** and **2 tasks** remained intact, and the backend reconnected automatically.

### Horizontal Pod Autoscaling (`k8s/backend-hpa.yaml`)
- Enabled Minikube `metrics-server` (`kubectl top nodes` and `kubectl top pods -n taskflow` verified).
- Configured `backend-hpa` targeting `Deployment/backend` with `minReplicas: 1`, `maxReplicas: 3`, and `70%` average CPU utilization.
- *Note*: An initial 45-second sequential `wget` load test against `/api/hello` raised backend CPU utilization from `3%` to `4%`, which did not cross the `70%` threshold; automatic scale-up above 1 replica has not yet been triggered under heavier concurrent load.

### Application & Cluster Monitoring (`k8s/monitoring/`)
- **Spring Boot Actuator & Micrometer**: Exposes `/actuator/health`, `/actuator/metrics`, and `/actuator/prometheus` internally on port `8080`.
- **Prometheus & `kube-state-metrics`**: Scrapes `taskflow-backend`, `kube-state-metrics`, and `kubernetes-cadvisor` every `15s` in the `monitoring` namespace.
- **Grafana Dashboard (`TaskFlow AI - Kubernetes & Spring Boot Monitoring`)**: Pre-provisioned with 11 panels covering Backend Health, JVM Memory & Live Threads, HTTP Request Rate, 4xx/5xx Errors, API Latency, Pod CPU/Memory, HPA Replicas, and Pod Restarts.
- **Grafana Alerting**: Provisioned 4 alert rules (`Backend Unavailable`, `Sustained High Backend CPU`, `High HTTP 5xx Error Rate`, `Repeated Backend Pod Restarts`).
- **Local Access**:
  - Grafana: `kubectl port-forward -n monitoring svc/grafana 3001:3000` (`http://localhost:3001`)
  - Prometheus: `kubectl port-forward -n monitoring svc/prometheus 9090:9090` (`http://localhost:9090`)

### Infrastructure as Code (`terraform/`)
- **Local Docker Provider (`kreuzwerker/docker`)**: Provisions a standalone local MySQL 8.0 container (`taskflow-terraform-db`) and a dedicated persistent Docker volume (`taskflow_terraform_mysql_data`) using variables, sensitive password handling, and outputs.
- **Scope**: Terraform provisions **local Docker infrastructure only**; AWS cloud deployment is outside the current project scope.

---

## 4. Project Structure

```text
taskflow-ai/
├── .github/
│   └── workflows/
│       └── ci.yml                  # GitHub Actions CI pipeline
├── backend/
│   ├── .mvn/wrapper/               # Maven Wrapper
│   ├── src/                        # Spring Boot source & tests
│   ├── .dockerignore
│   ├── Dockerfile                  # Multi-stage Java 21 build
│   ├── mvnw / mvnw.cmd
│   └── pom.xml
├── taskflow-ai/
│   ├── public/
│   ├── src/                        # React 19 + Vite 8 source
│   ├── .dockerignore
│   ├── .env.example
│   ├── Dockerfile                  # Multi-stage Node 22 + Nginx build
│   ├── nginx.conf                  # SPA routing + /api/ reverse proxy
│   ├── package.json
│   └── vite.config.js
├── k8s/
│   ├── namespace.yaml
│   ├── mysql-secret.yaml
│   ├── mysql-pvc.yaml
│   ├── mysql-deployment.yaml
│   ├── mysql-service.yaml
│   ├── backend-deployment.yaml
│   ├── backend-service.yaml
│   ├── backend-hpa.yaml
│   ├── frontend-deployment.yaml
│   └── frontend-service.yaml
├── terraform/
│   ├── main.tf                     # Docker provider & MySQL container/volume
│   ├── variables.tf
│   ├── outputs.tf
│   ├── terraform.tfvars.example
│   └── README.md
├── .env.example                    # Root Compose environment template
├── .gitignore
├── docker-compose.yml
└── README.md
```

---

## 5. Setup Instructions

### A. Running with Docker Compose

1. Create your local `.env` file from the template and set `DB_PASSWORD`:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Build and start all containers:
   ```powershell
   docker compose up --build -d
   ```
3. Open **http://localhost:3000** in your browser.

---

### B. Running on Minikube

1. Start Minikube with the Docker driver and enable Metrics Server:
   ```powershell
   minikube start --driver=docker
   minikube addons enable metrics-server
   ```
2. Load the local Docker images into Minikube:
   ```powershell
   minikube image load taskflow-ai-backend:latest
   minikube image load taskflow-ai-frontend:latest
   ```
3. Apply the Kubernetes manifests:
   ```powershell
   kubectl apply -f k8s/namespace.yaml
   kubectl apply -f k8s/mysql-secret.yaml
   kubectl apply -f k8s/mysql-pvc.yaml
   kubectl apply -f k8s/mysql-deployment.yaml
   kubectl apply -f k8s/mysql-service.yaml
   kubectl apply -f k8s/backend-deployment.yaml
   kubectl apply -f k8s/backend-service.yaml
   kubectl apply -f k8s/backend-hpa.yaml
   kubectl apply -f k8s/frontend-deployment.yaml
   kubectl apply -f k8s/frontend-service.yaml
   ```
4. Verify pods, services, PVC, and HPA:
   ```powershell
   kubectl get pods,svc -n taskflow
   kubectl get pvc -n taskflow
   kubectl get hpa -n taskflow
   ```
5. Access the application in your browser:
   ```powershell
   minikube service frontend -n taskflow
   ```

---

### C. Running Local Infrastructure with Terraform

1. Navigate to `terraform/` and create `terraform.tfvars` from the example file:
   ```powershell
   cd terraform
   Copy-Item terraform.tfvars.example terraform.tfvars
   ```
2. Initialize, validate, and preview:
   ```powershell
   terraform init
   terraform validate
   terraform plan
   ```
3. Apply or destroy:
   ```powershell
   terraform apply
   terraform destroy
   ```
