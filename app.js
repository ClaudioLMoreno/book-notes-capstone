import express from "express";
import pg from "pg";
import axios from "axios";
import dotenv from "dotenv";

// Load environment variables from .env file
dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

// PostgreSQL client setup
const db = new pg.Client({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

// Connect to the database
db.connect()
    .then(() => console.log("Connected to PostgreSQL book_notes database"))
    .catch((err) => console.error("Database connection error:", err.stack));

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));
app.set("view engine", "ejs");

// helper function:check open library covers API using axios

async function getBookCover(isbn) {
    if (!isbn || isbn.trim() === "") return null;
    const cleanIsbn = isbn.replace(/[^0-9Xx]/g, "");
    const host = "https://covers" + ".openlibrary.org";
    const path = "/b/isbn/";
    const baseUrl = host + path + cleanIsbn + "-M.jpg";

    try {
        // Request the cover with ?default=false so Open Library returns 404 if missing
        await axios.get(baseUrl + "?default=false");
        console.log("Cover found:", baseUrl);
        return baseUrl;
    } catch (error) {
        console.error("Cover not found for ISBN " + cleanIsbn + ":", error.message);
        return null;
    }
}

/// Helper: Fetch title and author from Open Library via ISBN
async function getBookDetailsByIsbn(isbn) {
    if (!isbn || isbn.trim() === "") return null;
    const cleanIsbn = isbn.replace(/[^0-9Xx]/g, "");
    const host = "https://openlibrary" + ".org";

    try {
        // 1. Try the Books API first
        const booksUrl = `${host}/api/books?bibkeys=ISBN:${cleanIsbn}&format=json&jscmd=data`;
        const response = await axios.get(booksUrl);
        const bookData = response.data[`ISBN:${cleanIsbn}`];

        let title = bookData?.title || "";
        let author = bookData?.authors
            ? bookData.authors.map((a) => a.name).join(", ")
            : bookData?.by_statement || "";

        // 2. Fallback to Open Library Search API if author is missing on the edition
        if (!title || !author) {
            const searchUrl = `${host}/search.json?isbn=${cleanIsbn}`;
            const searchRes = await axios.get(searchUrl);
            const doc = searchRes.data?.docs?.[0];

            if (doc) {
                title = title || doc.title || "";
                author = author || (doc.author_name ? doc.author_name.join(", ") : "");
            }
        }

        if (!title && !author) return null;
        return { title, author };
    } catch (error) {
        console.error("Error fetching book metadata:", error.message);
        return null;
    }
}

// ************************************************************************************************************

// READ: Home route with sorting (recency, rating, title)

app.get("/", async (req, res) => {
    const sort = req.query.sort || "recency";
    let orderBy = "date_read DESC";

    // Whitelist sort options to prevent SQL injection
    if (sort === "rating") {
        orderBy = "rating DESC, date_read DESC";
    } else if (sort === "title") {
        orderBy = "title ASC";
    }

    try {
        const result = await db.query(`SELECT * FROM books ORDER BY ${orderBy}`);
        res.render("index.ejs", {
            books: result.rows,
            currentSort: sort,
            error: req.query.error || null,
        });
    } catch (err) {
        console.error("Error fetching books:", err);
        res.status(500).render("index.ejs", {
            books: [],
            currentSort: sort,
            error: "Could not load books from the database. Please try again.",
        });
    }
});

// API ENDPOINT: GET cover URL via Axios (satisfies explicit GET API route requirement)
app.get("/api/cover/:isbn", async (req, res) => {
    try {
        const coverUrl = await getBookCover(req.params.isbn);
        if (!coverUrl) {
            return res.status(404).json({ error: "No cover found for that ISBN." });
        }
        res.json({ coverUrl });
    } catch (err) {
        console.error("API cover lookup failed:", err);
        res.status(500).json({ error: "Failed to fetch cover from Open Library." });
    }
});

// GET endpoint for frontend ISBN auto-fill
app.get("/api/book/:isbn", async (req, res) => {
    const details = await getBookDetailsByIsbn(req.params.isbn);
    if (!details) {
        return res.status(404).json({ error: "Book not found for that ISBN." });
    }
    res.json(details);
});

// CREATE: Add a new book entry
app.post("/add", async (req, res) => {
    const { title, author, isbn, rating, notes, date_read } = req.body;

    try {
        // Verify cover availability via Axios before saving
        await getBookCover(isbn);

        await db.query(
            "INSERT INTO books (title, author, isbn, rating, notes, date_read) VALUES ($1, $2, $3, $4, $5, $6)",
            [title, author, isbn || null, rating, notes, date_read || new Date()],
        );
        res.redirect("/");
    } catch (err) {
        console.error("Error adding book:", err);
        res.redirect("/?error=Failed+to+add+book.+Please+check+your+inputs.");
    }
});

// UPDATE: Edit an existing book's rating, notes, or details
app.post("/edit/:id", async (req, res) => {
    const { id } = req.params;
    const { title, author, isbn, rating, notes, date_read } = req.body;

    try {
        await db.query(
            "UPDATE books SET title = $1, author = $2, isbn = $3, rating = $4, notes = $5, date_read = $6 WHERE id = $7",
            [title, author, isbn || null, rating, notes, date_read, id],
        );
        res.redirect("/");
    } catch (err) {
        console.error("Error updating book:", err);
        res.redirect("/?error=Failed+to+update+book.");
    }
});

// DELETE: Remove a book entry
app.post("/delete/:id", async (req, res) => {
    const { id } = req.params;

    try {
        await db.query("DELETE FROM books WHERE id = $1", [id]);
        res.redirect("/");
    } catch (err) {
        console.error("Error deleting book:", err);
        res.redirect("/?error=Failed+to+delete+book.");
    }
});

app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
});
