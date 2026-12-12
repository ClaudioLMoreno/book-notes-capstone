# Book Notes Capstone Project

A full-stack web application inspired by Derek Sivers' book notes, built with **Node.js**, **Express**, **PostgreSQL (`pg`)**, **EJS**, and **Axios**. Users can log books they have read, rate them, store detailed notes, fetch book covers and metadata automatically via ISBN using the Open Library API, and sort entries by recency, rating, or title.

## Features

- **Full CRUD Operations**: Add, view, edit, and delete book entries persisted in PostgreSQL.
- **Open Library API Integration**: Automatically fetches book cover images and auto-fills book titles and authors using an ISBN.
- **Dynamic Sorting**: Sort your reading list by newest (`date_read`), highest rating (`rating`), or alphabetically (`title`).
- **Server-Side Rendering**: Clean, editorial UI rendered with EJS templates and custom CSS.

## Tech Stack

- **Backend**: Node.js, Express.js
- **Database**: PostgreSQL with `pg` (node-postgres)
- **Templating & Styling**: EJS, HTML5, CSS3
- **HTTP Client**: Axios

## Prerequisites

- [Node.js](https://nodejs.org) (v18+ recommended)
- [PostgreSQL](https://postgresql.org) installed and running locally

## Installation & Setup

### 1. Clone the Repository

```bash
git clone https://github.com/ClaudioLMoreno/book-notes-capstone.git
cd book-notes-capstone
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up the PostgreSQL Database

Open `psql` or **pgAdmin** and create the database and `books` table:

```sql
CREATE DATABASE book_notes;
```

Connect to `book_notes` and run:

```sql
CREATE TABLE books (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    author VARCHAR(255) NOT NULL,
    isbn VARCHAR(20),
    rating INTEGER CHECK (rating >= 1 AND rating <= 10),
    notes TEXT,
    date_read DATE NOT NULL DEFAULT CURRENT_DATE
);
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory and add your PostgreSQL credentials:

```env
DB_USER=postgres
DB_HOST=localhost
DB_NAME=book_notes
DB_PASSWORD=your_postgres_password
DB_PORT=5432
PORT=3000
```

### 5. Start the Server

```bash
npm start
```

_(Or use `nodemon app.js` during development)._

Visit `http://localhost:3000` in your browser.
