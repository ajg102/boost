# Boost Monorepo

This is a monorepo containing the Boost application and its supporting packages. This guide will help you set up and run the application locally.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Monorepo Setup](#monorepo-setup)
- [pnpm Installation](#pnpm-installation)
- [AWS Credentials Setup](#aws-credentials-setup)
- [Docker Setup](#docker-setup)
- [Database Migrations](#database-migrations)
- [OpenFGA Setup](#openfga-setup)
- [Running the Application](#running-the-application)
- [Package Commands](#package-commands)

## Prerequisites

- Node.js (v20 or higher)
- Docker and Docker Compose
- AWS CLI configured
- pnpm (see installation instructions below)

## Monorepo Setup

This repository uses:

- **pnpm** for package management
- **Turbo** for build orchestration
- **Workspaces** to manage multiple packages

The monorepo contains:

- **apps/**: Application code
  - `web/`: Next.js web application
  - `metrics-worker/`: Metrics processing worker
  - `scheduled-tasks/`: Scheduled background tasks
- **packages/**: Shared packages
  - `config/`: Configuration utilities
  - `db/`: Database access layer (Knex)
  - `emails/`: Email templates
  - `logger/`: Logging utilities
  - `openfga/`: OpenFGA authorization client
  - `types/`: Shared TypeScript types
  - `utils/`: Shared utilities
- **infra/**: AWS CDK infrastructure code

## pnpm Installation

This project uses pnpm v10.19.0 as specified in `packageManager`. Install pnpm using one of the following methods:

### Using npm

```bash
npm install -g pnpm@10.19.0
```

### Using Homebrew (macOS)

```bash
brew install pnpm
```

### Using Corepack (Alternative)

If you prefer using corepack (comes with Node.js 16.9+):

```bash
# Enable corepack
corepack enable

# Install pnpm
corepack prepare pnpm@10.19.0 --activate
```

### Verify Installation

```bash
pnpm --version
# Should output: 10.19.0
```

## AWS Credentials Setup

The application requires AWS credentials configured with the profile name `boost`. Set this up using the AWS CLI:

### Option 1: Using AWS CLI Configure

```bash
aws configure --profile boost
```

You'll be prompted to enter:

- AWS Access Key ID
- AWS Secret Access Key
- Default region (e.g., `us-east-1`)
- Default output format (e.g., `json`)

### Option 2: Using Environment Variables

Alternatively, you can set environment variables:

```bash
export AWS_PROFILE=boost
export AWS_REGION=us-east-1
```

### Option 3: Using Credentials File

Edit `~/.aws/credentials`:

```ini
[boost]
aws_access_key_id = YOUR_ACCESS_KEY_ID
aws_secret_access_key = YOUR_SECRET_ACCESS_KEY
```

And `~/.aws/config`:

```ini
[profile boost]
region = us-east-1
```

### Verify AWS Configuration

```bash
aws sts get-caller-identity --profile boost
```

## Docker Setup

The application requires PostgreSQL and OpenFGA running in Docker containers. The `docker-compose.yml` file is configured to set up both services.

### Start Docker Services

```bash
# Start PostgreSQL and OpenFGA
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Stop and remove volumes (clean slate)
docker-compose down -v
```

### Services

- **PostgreSQL**: Available at `localhost:5432`

  - User: `app`
  - Password: `app`
  - Database: `boost`

- **OpenFGA**: Available at `localhost:8080` (HTTP) and `localhost:8081` (gRPC)
  - Playground: `http://localhost:3001`
  - Uses the same PostgreSQL instance with database `authz`

### Verify Docker Services

```bash
# Check if containers are running
docker-compose ps

# Test PostgreSQL connection
docker-compose exec pg psql -U app -d boost -c "SELECT version();"

# Check OpenFGA health
curl http://localhost:8080/healthz
```

## Database Migrations

The database migrations are managed using Knex and located in `packages/db/migrations/`.

### Run Migrations

From the root directory:

```bash
# Run all pending migrations
pnpm --filter @boost/db db:migrate
```

Or from the `packages/db` directory:

```bash
cd packages/db
pnpm db:migrate
```

### Rollback Migrations

```bash
# Rollback the last migration
pnpm --filter @boost/db db:rollback
```

### Environment Variables for Database

The database connection uses these environment variables (defaults shown):

```bash
STAGE=dev
PG_HOST=127.0.0.1
PG_PORT=5432
PG_USER=app
PG_PASSWORD=app
PG_DATABASE=boost
APP_ENV=local
```

Create a `.env` file in the root directory if you need to override these defaults.

## OpenFGA Setup

OpenFGA migrations run automatically when Docker Compose starts (via the `migrate` service). However, you may need to create the store manually for local development.

### Create OpenFGA Store

```bash
# Navigate to the openfga package
cd packages/openfga

# Run the migration script (requires fga CLI)
./scripts/migrate.sh
```

Or manually using the OpenFGA CLI:

```bash
fga store create --name "boost-dev" --model "packages/openfga/model/v1.fga"
```

### OpenFGA Environment Variables

```bash
OPENFGA_API_URL=http://localhost:8080
OPENFGA_STORE_ID=<your-store-id>
OPENFGA_AUTH_TOKEN=<your-auth-token>
```

The store ID can be found in the OpenFGA API response or by listing stores:

```bash
fga store list
```

## Running the Application

### Install Dependencies

First, install all dependencies:

```bash
pnpm install
```

### Build Required Packages

Some packages need to be built before the web app can run:

```bash
# Build config and types packages (required by web app)
pnpm --filter @boost/config build
pnpm --filter @boost/types build
```

### Start the Web Application

```bash
# Development mode (with hot reload)
pnpm --filter @boost/web dev

# Or use the root dev command (runs all dev scripts in parallel)
pnpm dev
```

The web application will be available at `http://localhost:3000` (or the port specified by Next.js).

### Production Build

```bash
# Build the web application
pnpm --filter @boost/web build

# Start the production server
pnpm --filter @boost/web start
```

## Package Commands

### Root Level Commands

```bash
# Build all packages
pnpm build

# Run all dev scripts in parallel
pnpm dev

# Run linting across all packages
pnpm lint

# Run type checking
pnpm typecheck

# Run tests
pnpm test
```

### Apps

#### Web Application (`@boost/web`)

```bash
# Development
pnpm --filter @boost/web dev

# Build
pnpm --filter @boost/web build

# Start production server
pnpm --filter @boost/web start

# Lint
pnpm --filter @boost/web lint

# Test
pnpm --filter @boost/web test
pnpm --filter @boost/web test:watch
pnpm --filter @boost/web coverage
```

#### Metrics Worker (`@boost/worker`)

```bash
# Development
pnpm --filter @boost/worker dev

# Build
pnpm --filter @boost/worker build

# Start
pnpm --filter @boost/worker start
```

#### Scheduled Tasks (`@boost/scheduled-tasks`)

```bash
# Build
pnpm --filter @boost/scheduled-tasks build
```

### Packages

#### Config (`@boost/config`)

```bash
# Build
pnpm --filter @boost/config build

# Development (watch mode)
pnpm --filter @boost/config dev

# Lint
pnpm --filter @boost/config lint

# Type check
pnpm --filter @boost/config type-check
```

#### Database (`@boost/db`)

```bash
# Build
pnpm --filter @boost/db build

# Development (watch mode)
pnpm --filter @boost/db dev

# Run migrations
pnpm --filter @boost/db db:migrate

# Rollback migrations
pnpm --filter @boost/db db:rollback
```

#### Types (`@boost/types`)

```bash
# Build
pnpm --filter @boost/types build

# Development (watch mode)
pnpm --filter @boost/types dev

# Lint
pnpm --filter @boost/types lint

# Type check
pnpm --filter @boost/types type-check
```

#### OpenFGA (`@boost/openfga`)

```bash
# Build
pnpm --filter @boost/openfga build

# Development (watch mode)
pnpm --filter @boost/openfga dev

# Lint
pnpm --filter @boost/openfga lint

# Type check
pnpm --filter @boost/openfga type-check
```

#### Emails (`@boost/emails`)

```bash
# Build
pnpm --filter @boost/emails build

# Development (email preview server)
pnpm --filter @boost/emails dev

# Lint
pnpm --filter @boost/emails lint

# Type check
pnpm --filter @boost/emails type-check
```

#### Logger (`@boost/logger`)

```bash
# Build
pnpm --filter @boost/logger build
```

#### Utils (`@boost/utils`)

```bash
# Build
pnpm --filter @boost/utils build

# Development (watch mode)
pnpm --filter @boost/utils dev

# Lint
pnpm --filter @boost/utils lint

# Type check
pnpm --filter @boost/utils type-check
```

#### Infrastructure (`@boost/infra`)

```bash
# Build
pnpm --filter @boost/infra build

# Synthesize CDK stack
pnpm --filter @boost/infra synth

# Deploy to AWS (requires boost profile)
pnpm --filter @boost/infra deploy:aws

# Bootstrap CDK (first time setup)
pnpm --filter @boost/infra bootstrap:aws
```

## Quick Start Summary

1. **Install pnpm**: `npm install -g pnpm@10.19.0`
2. **Install dependencies**: `pnpm install`
3. **Configure AWS**: `aws configure --profile boost`
4. **Start Docker services**: `docker-compose up -d`
5. **Run database migrations**: `pnpm --filter @boost/db db:migrate`
6. **Build required packages**: `pnpm --filter @boost/config build && pnpm --filter @boost/types build`
7. **Start web app**: `pnpm --filter @boost/web dev`

## Troubleshooting

### Port Already in Use

If port 5432 (PostgreSQL) is already in use, you can:

- Stop the existing PostgreSQL service
- Change the port in `docker-compose.yml`

### Migration Errors

If migrations fail:

1. Ensure Docker containers are running: `docker-compose ps`
2. Check PostgreSQL is healthy: `docker-compose exec pg pg_isready -U app`
3. Verify environment variables are set correctly

### AWS Credentials Issues

If you see AWS credential errors:

1. Verify profile exists: `aws configure list --profile boost`
2. Test credentials: `aws sts get-caller-identity --profile boost`
3. Ensure `AWS_PROFILE=boost` is set in your environment

### Build Errors

If packages fail to build:

1. Ensure dependencies are installed: `pnpm install`
2. Build packages in order (config and types first)
3. Clear node_modules and reinstall: `rm -rf node_modules && pnpm install`

## Additional Resources

- [pnpm Documentation](https://pnpm.io/)
- [Turbo Documentation](https://turbo.build/repo/docs)
- [Knex Documentation](https://knexjs.org/)
- [OpenFGA Documentation](https://openfga.dev/)
- [Next.js Documentation](https://nextjs.org/docs)
