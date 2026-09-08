require("dotenv").config();
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mysql = require("mysql2/promise");
const path = require("path");

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || "change-this-secret-in-production";

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "bugtracker",
});
pool.getConnection()
  .then((connection) => {
    console.log("✅ Connected to Ubuntu MySQL database!");
    connection.release();
  })
  .catch((err) => {
    console.error("❌ Database connection failed:", err.message);
  });

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ message: "Login required" });

  const token = header.split(" ")[1];
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

function roles(...allowed) {
  return (req, res, next) => {
    if (!allowed.includes(req.user.role)) {
      return res.status(403).json({ message: "Access denied" });
    }
    next();
  };
}

app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password, role = "tester" } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email and password are required" });
    }
    if (!["admin","developer","tester"].includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }

    const [existing] = await pool.query("SELECT id FROM users WHERE email=?", [email]);
    if (existing.length) return res.status(409).json({ message: "Email already registered" });

    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      "INSERT INTO users(name,email,password,role) VALUES(?,?,?,?)",
      [name, email, hash, role]
    );

    res.status(201).json({ message: "Registered successfully", userId: result.insertId });
  } catch (err) {
    res.status(500).json({ message: "Registration failed", error: err.message });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const [rows] = await pool.query("SELECT * FROM users WHERE email=?", [email]);
    if (!rows.length || !(await bcrypt.compare(password, rows[0].password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const user = rows[0];
    const token = jwt.sign(
      { id: user.id, name: user.name, role: user.role },
      JWT_SECRET,
      { expiresIn: "2h" }
    );

    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    res.status(500).json({ message: "Login failed", error: err.message });
  }
});

app.get("/api/users", auth, async (req, res) => {
  const [rows] = await pool.query("SELECT id,name,email,role FROM users ORDER BY name");
  res.json(rows);
});

app.get("/api/bugs", auth, async (req, res) => {
  try {
    const { status, priority, search } = req.query;
    let sql = `
      SELECT b.*, r.name AS reporter_name, a.name AS assignee_name
      FROM bugs b
      JOIN users r ON b.reported_by=r.id
      LEFT JOIN users a ON b.assigned_to=a.id
      WHERE 1=1`;
    const params = [];

    if (status) { sql += " AND b.status=?"; params.push(status); }
    if (priority) { sql += " AND b.priority=?"; params.push(priority); }
    if (search) {
      sql += " AND (b.title LIKE ? OR b.description LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }

    sql += " ORDER BY b.created_at DESC";
    const [rows] = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: "Could not load bugs", error: err.message });
  }
});

app.post("/api/bugs", auth, async (req, res) => {
  try {
    const { title, description, priority = "Medium", assigned_to = null } = req.body;
    if (!title || !description) {
      return res.status(400).json({ message: "Title and description are required" });
    }

    const [result] = await pool.query(
      "INSERT INTO bugs(title,description,priority,reported_by,assigned_to,status) VALUES(?,?,?,?,?,?)",
      [title, description, priority, req.user.id, assigned_to || null, assigned_to ? "Assigned" : "Open"]
    );

    const bugId = result.insertId;
    await pool.query(
      "INSERT INTO bug_history(bug_id,user_id,action,old_value,new_value) VALUES(?,?,?,?,?)",
      [bugId, req.user.id, "Bug created", null, assigned_to ? "Assigned" : "Open"]
    );

    res.status(201).json({ message: "Bug created", bugId });
  } catch (err) {
    res.status(500).json({ message: "Could not create bug", error: err.message });
  }
});

app.get("/api/bugs/:id", auth, async (req, res) => {
  const [rows] = await pool.query(`
    SELECT b.*, r.name AS reporter_name, a.name AS assignee_name
    FROM bugs b
    JOIN users r ON b.reported_by=r.id
    LEFT JOIN users a ON b.assigned_to=a.id
    WHERE b.id=?`, [req.params.id]);

  if (!rows.length) return res.status(404).json({ message: "Bug not found" });
  res.json(rows[0]);
});

app.put("/api/bugs/:id", auth, async (req, res) => {
  try {
    const { status, priority, assigned_to } = req.body;
    const [oldRows] = await pool.query("SELECT * FROM bugs WHERE id=?", [req.params.id]);
    if (!oldRows.length) return res.status(404).json({ message: "Bug not found" });

    const old = oldRows[0];
    const newStatus = status || old.status;
    const newPriority = priority || old.priority;
    const newAssignee = assigned_to === undefined ? old.assigned_to : (assigned_to || null);

    await pool.query(
      "UPDATE bugs SET status=?,priority=?,assigned_to=? WHERE id=?",
      [newStatus, newPriority, newAssignee, req.params.id]
    );

    if (old.status !== newStatus) {
      await pool.query(
        "INSERT INTO bug_history(bug_id,user_id,action,old_value,new_value) VALUES(?,?,?,?,?)",
        [req.params.id, req.user.id, "Status changed", old.status, newStatus]
      );
    }

    if (old.assigned_to !== newAssignee) {
      await pool.query(
        "INSERT INTO bug_history(bug_id,user_id,action,old_value,new_value) VALUES(?,?,?,?,?)",
        [req.params.id, req.user.id, "Assignee changed",
         String(old.assigned_to || "Unassigned"), String(newAssignee || "Unassigned")]
      );
    }

    res.json({ message: "Bug updated" });
  } catch (err) {
    res.status(500).json({ message: "Could not update bug", error: err.message });
  }
});

app.delete("/api/bugs/:id", auth, roles("admin"), async (req, res) => {
  const [result] = await pool.query("DELETE FROM bugs WHERE id=?", [req.params.id]);
  if (!result.affectedRows) return res.status(404).json({ message: "Bug not found" });
  res.json({ message: "Bug deleted" });
});

app.post("/api/bugs/:id/comments", auth, async (req, res) => {
  const { comment } = req.body;
  if (!comment) return res.status(400).json({ message: "Comment is required" });

  const [bug] = await pool.query("SELECT id FROM bugs WHERE id=?", [req.params.id]);
  if (!bug.length) return res.status(404).json({ message: "Bug not found" });

  const [result] = await pool.query(
    "INSERT INTO comments(bug_id,user_id,comment) VALUES(?,?,?)",
    [req.params.id, req.user.id, comment]
  );
  res.status(201).json({ message: "Comment added", commentId: result.insertId });
});

app.get("/api/bugs/:id/comments", auth, async (req, res) => {
  const [rows] = await pool.query(`
    SELECT c.id,c.comment,c.created_at,u.name,u.role
    FROM comments c JOIN users u ON c.user_id=u.id
    WHERE c.bug_id=? ORDER BY c.created_at ASC`, [req.params.id]);
  res.json(rows);
});

app.get("/api/bugs/:id/history", auth, async (req, res) => {
  const [rows] = await pool.query(`
    SELECT h.action,h.old_value,h.new_value,h.created_at,u.name
    FROM bug_history h JOIN users u ON h.user_id=u.id
    WHERE h.bug_id=? ORDER BY h.created_at DESC`, [req.params.id]);
  res.json(rows);
});

app.get("/api/dashboard/stats", auth, async (req, res) => {
  const [rows] = await pool.query(`
    SELECT
      COUNT(*) total,
      SUM(status='Open') open_count,
      SUM(status='Assigned') assigned_count,
      SUM(status='In Progress') progress_count,
      SUM(status='Fixed') fixed_count,
      SUM(status='Tested') tested_count,
      SUM(status='Closed') closed_count,
      SUM(priority='Critical') critical_count
    FROM bugs`);
  res.json(rows[0]);
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// return current user from token
app.get("/api/me", auth, (req, res) => {
  res.json(req.user);
});

if (require.main === module) {
  app.listen(PORT, () => console.log(`Bug Tracker running at http://localhost:${PORT}`));
}

module.exports = app;
