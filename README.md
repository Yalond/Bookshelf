# Self-Hosted Ebook Library

A comprehensive, self-hosted web application for managing and reading your ebook collection.

## Features

-   **Library Management**: Upload and organize your EPUB and PDF collection.
-   **Reading**: Built-in reader for EPUBs, with progress tracking.
-   **User Management**: Multi-user support with admin controls.
-   **Tagging**: Per-user tagging system with advanced search (`@tag` support).
-   **Dark Mode**: Sleek UI with dark/light mode toggle.

## Quick Start (Docker)

The easiest way to run the library is using Docker.

1.  **Prerequisites**: Ensure you have [Docker](https://www.docker.com/) and `docker-compose` installed.
2.  **Run**:
    ```bash
    docker-compose up -d
    ```
3.  **Access**: Open your browser at `http://localhost:3001`.
4.  **Login**: Use the default credentials:
    -   Username: `admin`
    -   Password: `admin`

### Customizing the Books Directory

By default, books are stored in a `./library` folder created in the project directory. To use your own existing books folder:

1.  Create a `.env` file in the project root (or set the variable in your shell):
    ```bash
    BOOKS_DIR=/path/to/your/books
    ```
2.  Run `docker-compose up -d` again.

### Data Persistence

-   **Books**: Stored in `./library` (or your custom `BOOKS_DIR`).
-   **Covers**: Stored in `./covers`.
-   **Database**: SQLite database stored in `./data/dev.db`.

## Development

1.  **Server**:
    ```bash
    cd server
    npm install
    npm run dev
    ```
2.  **Client**:
    ```bash
    cd client
    npm install
    npm run dev
    ```
