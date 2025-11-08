const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('templates'));

// ✅ Connect to the SQLite database
const db = new sqlite3.Database('./placementdb', (err) => {
  if (err) return console.error(' Database connection error:', err.message);
  console.log(' Connected to placementdb database.');
});

// ✅ Create student table if not exists
db.run(`
  CREATE TABLE IF NOT EXISTS student (
    roll_no TEXT PRIMARY KEY,
    name TEXT,
    department TEXT,
    year INTEGER,
    cgpa REAL,
    phone TEXT,
    address TEXT
  )
`);

// ✅ Save or update student details
app.post('/student/update', (req, res) => {
  const { roll_no, name, department, year, cgpa, phone, address } = req.body;

  const query = `
    INSERT INTO student (roll_no, name, department, year, cgpa, phone, address, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'Pending')
    ON CONFLICT(roll_no) DO UPDATE SET
      name=excluded.name,
      department=excluded.department,
      year=excluded.year,
      cgpa=excluded.cgpa,
      phone=excluded.phone,
      address=excluded.address;
      status=excluded.status;
  `;

  db.run(query, [roll_no, name, department, year, cgpa, phone, address], (err) => {
    if (err) {
      console.error(' Error saving student:', err.message);
      return res.status(500).json({ status: 'error', message: 'Database error.' });
    }
    res.json({ status: 'success', message: 'Student details saved successfully.' });
  });
});

// ✅ Fetch all job postings
app.get('/api/jobs', (req, res) => {
  db.all('SELECT * FROM job', [], (err, rows) => {
    if (err) {
      console.error(' Error fetching jobs:', err.message);
      return res.status(500).json({ status: 'error', message: 'Failed to load jobs.' });
    }
    res.json({ status: 'success', jobs: rows });
  });
});

// ✅ Add a new job (Company Dashboard)
app.post('/api/add-job', (req, res) => {
  const { title, location, salary, cgpa, deadline } = req.body;
  console.log("📦 Received job:", req.body);

  const sql = `
    INSERT INTO job (company_id, role, ctc, location, criteria_cgpa, deadline)
    VALUES (1, ?, ?, ?, ?, ?)
  `;

  db.run(sql, [title, salary, location, cgpa, deadline], (err) => {
    if (err) {
      console.error(" Error inserting job:", err.message);
      return res.json({ status: "error", message: "Failed to post job." });
    }
    console.log("Job posted successfully!");
    res.json({ status: "success", message: "Job posted successfully!" });
  });
});

// ✅ Register new user
app.post("/register", (req, res) => {
  const { username, password, email, phone, role } = req.body;

  if (!username || !password || !email || !phone || !role) {
    return res.status(400).json({ status: "error", message: "All fields are required." });
  }

  const sql = `
    INSERT INTO User (username, password, email, phone, role)
    VALUES (?, ?, ?, ?, ?)
  `;

  db.run(sql, [username, password, email, phone, role], (err) => {
    if (err) {
      console.error(" Database insert failed:", err.message);
      return res.status(500).json({ status: "error", message: "Database insert failed: " + err.message });
    }
    console.log("User registered successfully!");
    res.json({ status: "success", message: "User registered successfully!" });
  });
});

// ✅ Login route
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  const query = `SELECT * FROM User WHERE email = ? AND password = ?`;

  db.get(query, [email, password], (err, row) => {
    if (err) {
      console.error(" Login error:", err.message);
      return res.status(500).json({ status: "error", message: "Database error during login." });
    }

    if (!row) {
      return res.json({ status: "error", message: "Invalid email or password." });
    }

    res.json({
      status: "success",
      message: "Login successful!",
      role: row.role,
      username: row.username,
    });
  });
});
// ✅ Filter jobs based on CGPA and skill
app.get("/api/jobs/filter", (req, res) => {
  const { cgpa = 0, skill = "" } = req.query;

  const query = `
    SELECT * FROM Job
    WHERE ? >= criteria_cgpa
      AND LOWER(role) LIKE LOWER(?)
    ORDER BY deadline ASC
  `;

  db.all(query, [cgpa, `%${skill}%`], (err, rows) => {
    if (err) {
      console.error("❌ Error filtering jobs:", err);
      return res.json({ status: "error", message: "Database query failed." });
    }

    res.json({
      status: "success",
      jobs: rows
    });
  });
});




// ✅ Fetch all students (for admin dashboard)
app.get('/students', (req, res) => {
  const query = `SELECT * FROM student`;
  db.all(query, [], (err, rows) => {
    if (err) {
      console.error("Error fetching students:", err.message);
      return res.status(500).json({ status: 'error', message: 'Failed to load students.' });
    }
    res.json({ status: 'success', students: rows });
  });
});

// ✅ Approve student
app.post('/students/approve/:roll_no', (req, res) => {
  const { roll_no } = req.params;
  const query = `UPDATE student SET status = 'Approved' WHERE roll_no = ?`;
  db.run(query, [roll_no], function (err) {
    if (err) {
      console.error('Error approving student:', err.message);
      return res.status(500).json({ status: 'error', message: 'Database error.' });
    }
    res.json({ status: 'success', message: 'Student approved successfully!' });
  });
});

// ✅ Reject student
app.post('/students/reject/:roll_no', (req, res) => {
  const { roll_no } = req.params;
  const query = `UPDATE student SET status = 'Rejected' WHERE roll_no = ?`;
  db.run(query, [roll_no], function (err) {
    if (err) {
      console.error('Error rejecting student:', err.message);
      return res.status(500).json({ status: 'error', message: 'Database error.' });
    }
    res.json({ status: 'success', message: 'Student rejected successfully!' });
  });
});
// ✅ DELETE a student by roll number
app.delete("/api/students/:roll_no", (req, res) => {
  const { roll_no } = req.params;
  const sql = "DELETE FROM student WHERE roll_no = ?";
  db.run(sql, [roll_no], function (err) {
    if (err) {
      console.error("Error deleting student:", err);
      res.status(500).json({ message: "Error deleting student" });
    } else if (this.changes === 0) {
      res.status(404).json({ message: "Student not found" });
    } else {
      res.json({ message: "Student deleted successfully" });
    }
  });
});


// ✅ Student stats (for dashboard cards)
app.get('/student/stats', (req, res) => {
  const query = `
    SELECT 
      COUNT(*) AS total,
      SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) AS pending,
      SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) AS approved,
      SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) AS rejected
    FROM student;
  `;
  db.get(query, [], (err, row) => {
    if (err) {
      console.error('Error fetching stats:', err.message);
      return res.status(500).json({ status: 'error', message: 'Failed to fetch stats.' });
    }
    res.json({ status: 'success', data: row });
  });
});

app.get('/students', (req, res) => {
  const { status } = req.query;
  let query = 'SELECT * FROM student';
  const params = [];

  if (status && status !== 'All Applications') {
    query += ' WHERE status = ?';
    params.push(status);
  }

  db.all(query, params, (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ students: rows });
  });
});




// ✅ Start server
app.listen(3000, () => {
  console.log(' Server is running on port 3000');
});

