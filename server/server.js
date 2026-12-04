
import "dotenv/config";
import express from "express";
import cors from "cors";
import pg from "pg";

const { Pool } = pg;

const app = express();

app.use(cors());
app.use(express.json());

// Connect to Supabase PostgreSQL
const db = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

// Test database connection
db.connect()
  .then((client) => {
    console.log("Connected to Supabase PostgreSQL!");
    client.release();
  })
  .catch((error) => {
    console.error("Database connection failed:", error.message);
  });

// READ: Get all items
app.get("/api/items", async (req, res) => {
  try {
    const result = await db.query(
      "SELECT * FROM items ORDER BY id DESC"
    );

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch items" });
  }
});

// CREATE: Add an item
app.post("/api/items", async (req, res) => {
  try {
    const { name, quantity, price } = req.body;

    const result = await db.query(
      `INSERT INTO items (name, quantity, price)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [name, Number(quantity) || 0, Number(price) || 0]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to add item" });
  }
});

// UPDATE: Edit an item
app.put("/api/items/:id", async (req, res) => {
  try {
    const { name, quantity, price } = req.body;

    const result = await db.query(
      `UPDATE items
       SET name = $1, quantity = $2, price = $3
       WHERE id = $4
       RETURNING *`,
      [name, Number(quantity) || 0, Number(price) || 0, req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Item not found" });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to update item" });
  }
});

// DELETE: Remove an item
app.delete("/api/items/:id", async (req, res) => {
  try {
    const result = await db.query(
      "DELETE FROM items WHERE id = $1 RETURNING *",
      [req.params.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Item not found" });
    }

    res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to delete item" });
  }
});
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
