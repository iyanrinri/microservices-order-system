# Microservices Backend Test - Order System

This project is a technical test for Backend Developer candidates. It simulates a distributed system using microservices architecture with asynchronous communication via RabbitMQ.

---

## Services Overview

| Service                | Description                                                   |
|------------------------|---------------------------------------------------------------|
| `order-service`        | Exposes an API to create orders and publishes `order.created` |
| `inventory-service`    | Listens to `order.created`, checks stock, and updates it      |
| `notification-service` | Logs a success message when inventory is updated              |

---

## 🛠️ Tech Stack

- Node.js + TypeScript
- NestJS (microservices framework)
- RabbitMQ (message broker)
- Docker & Docker Compose
- PostgreSQL (database with TypeORM)

---

## 🏃‍♂️ Running the Application (via Docker)

### 1. **Prerequisites**

- Docker & Docker Compose installed
- Ports `5672`, `15672` (RabbitMQ), `3000` (API), `5432` (PostgreSQL) should be free

### 2. **Clone the Repository**

```bash
git clone git@github.com:iyanrinri/microservices-order-system.git

cd microservices-order-system

docker-compose up --build 
```

### 3. **Environment Configuration (Optional)**

The system uses environment variables with sensible defaults. You can customize them by:

```bash
# Copy the example environment file
cp .env.example .env

# Edit .env file with your preferred values
nano .env
```

### 4. **Start All Services**

```bash
docker-compose up --build
```

---
