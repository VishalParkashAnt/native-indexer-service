# Native Indexer Service

This service is responsible for indexing blocks and transactions from the Cosmos-based blockchain into a PostgreSQL database. It also handles real-time updates via WebSockets and provides an API for querying indexed data.

## Prerequisites

- **Node.js**: v18 or higher
- **Docker**: For running infrastructure (PostgreSQL, Redis, RabbitMQ)
- **npm**: Package manager

## Installation

1.  **Clone the repository:**
    ```bash
    git clone <repository-url>
    cd native-indexer-service
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

3.  **Configure Environment:**
    Copy the example environment file and update it with your configuration.
    ```bash
    cp .env.example .env
    ```
    
    Update `.env` with your specific details:
    - `NATIVE_TENDERMINT_HTTP_HOST`: URL of the Tendermint RPC (e.g., `http://localhost:26657`)
    - `DATABASE_URL`: PostgreSQL connection string
    - `REDIS_HOST`: Redis host
    - `RABITMQ_URL`: RabbitMQ URL

## Infrastructure Setup

Use Docker Compose to start the required infrastructure services (PostgreSQL, Redis, RabbitMQ, pgAdmin):

```bash
docker-compose up -d
```

## Running the Application

### Development Mode
Runs the application with `nodemon` for hot-reloading.

```bash
npm run dev
```

### Production Build
Builds the TypeScript code to JavaScript in the `build/` directory.

```bash
npm run build
```

### Start Production
Runs the built application.

```bash
npm run start:production
```

## Project Structure

The project follows a modular architecture:

- **`src/core/`**: Core infrastructure (App, Database, Logger, Config).
- **`src/api/`**: Express routes and controllers.
- **`src/services/`**: Business logic (Blockchain, Indexer, Redis, RabbitMQ).
- **`src/repositories/`**: Database access layer using Prisma.
- **`src/jobs/`**: Background jobs and cron tasks.
- **`src/index.ts`**: Application entry point.

## Database Migrations

This project uses Prisma for ORM.

- **Generate Client:** `npm run generate:prisma`
- **Run Migrations:** `npm run migrate:dev`
- **Open Prisma Studio:** `npm run db:studio`

