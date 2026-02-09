# Self-Hosted Ebook Library

A premium, self-hosted web application for managing and reading your ebook collection (EPUB and PDF).

## Features

-   **Library Management**: Easily upload and organize your collection.
-   **Multi-Format Reading**: Integrated high-quality reader for EPUBs and PDFs.
-   **User Management**: Full control over user accounts, roles, and security.
-   **Tagging & Search**: Personalize your library with tags and find books instantly with advanced search (`@tag` filter supported).
-   **Agent API**: Self-describing API for agentic LLMs to interact with your library.
-   **Responsive & Dark Mode**: A stunning UI that feels like a native app on any device.

---

## 🚀 Quick Start (Docker)

The fastest and most reliable way to get up and running.

1.  **Run with Docker Compose**:
    ```bash
    docker-compose up -d --build
    ```
2.  **Access**: Open `http://localhost:3001`
3.  **Default Credentials**:
    -   Username: `admin`
    -   Password: `admin`

### Customizing Your Library Path
To mount an existing books folder:
1.  Create a `.env` file in the root project directory:
    ```bash
    BOOKS_DIR=/path/to/my/ebooks
    ```
2.  Restart the container: `docker-compose up -d`.

---

## 🛠️ Local Development (Non-Docker)

Follow these steps to run the application directly on your machine for development.

### 1. Prerequisites
- **Node.js**: Version 20 or higher.
- **npm**: Version 10 or higher.

### 2. Dependency Installation
Install dependencies for both the server and the client:
```bash
# From the root project directory
cd server && npm install
cd ../client && npm install
```

### 3. Database Setup (Prisma)
The application uses SQLite for easy setup. You need to initialize the database schema and seed the default admin account.

```bash
cd server

# Initialize/Sync database schema
npx prisma db push

# Seed the default admin user (admin/admin)
npx prisma db seed
```

### 4. Configuration
Create a `.env` file in the `server` directory (if not already present):
```env
PORT=3001
DATABASE_URL="file:./dev.db"
JWT_SECRET="your-secure-secret-key"
LIBRARY_PATH="./books"
```

### 5. Running the Application
You will need two terminal windows:

**Terminal 1: Server**
```bash
cd server
npm run dev
```

**Terminal 2: Client**
```bash
cd client
npm run dev
```

The application will be available at `http://localhost:5173`. The backend API runs on `http://localhost:3001`.

---

## 🛡️ Data Persistence
To ensure your data is safe:
-   **Books**: `./library` (Docker) or `./server/books` (Local).
-   **Covers**: `./covers` (Docker) or `./server/covers` (Local).
-   **Database**: `./data` (Docker, volume-mounted) or `./server/prisma/dev.db` (Local).

*Note: The database in `/data` is excluded from git to prevent conflicts.*
