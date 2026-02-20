const mysql = require('mysql2');
require('dotenv').config();

const db = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'tasktracker2',
  waitForConnections: true,
  connectionLimit: 10
});

/* ================= USERS TABLE ================= */
db.query(`
CREATE TABLE IF NOT EXISTS users (
  userid INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin','developer','teamleader','manager') NOT NULL
) ENGINE=InnoDB;
`, (err) => {
  if (err) console.error('❌ Users table error:', err);
  else console.log('✅ Users table ready');
});

/* ================= TASKS TABLE ================= */
db.query(`
CREATE TABLE IF NOT EXISTS tasks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  projectname VARCHAR(150) NOT NULL,
  tasks VARCHAR(255) NOT NULL,
  deadline DATE,
  priority ENUM('Low','Medium','High') NOT NULL
) ENGINE=InnoDB;
`, (err) => {
  if (err) console.error('❌ Tasks table error:', err);
  else console.log('✅ Tasks table ready');
});

/* ================= PROJECT TABLE ================= */
db.query(`
CREATE TABLE IF NOT EXISTS project (
  id INT AUTO_INCREMENT PRIMARY KEY,
  projectname VARCHAR(150) NOT NULL UNIQUE,
  deadline DATE,
  priority ENUM('Low','Medium','High'),
  created_by INT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (created_by) REFERENCES users(userid)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB;
`, err => {
  if (err) console.error('❌ Project table error:', err);
  else console.log('✅ Project table ready');
});
/* ================= PROJECT LOG TABLE ================= */
db.query(`
CREATE TABLE IF NOT EXISTS project_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  project_id INT NOT NULL,
  logtype ENUM('CREATE','UPDATE') NOT NULL,
  logtime DATETIME DEFAULT CURRENT_TIMESTAMP,
  loguser INT,

  FOREIGN KEY (project_id) REFERENCES project(id)
    ON DELETE CASCADE,
  FOREIGN KEY (loguser) REFERENCES users(userid)
    ON DELETE SET NULL
) ENGINE=InnoDB;
`, err => {
  if (err) console.error('❌ Project logs table error:', err);
  else console.log('✅ Project logs table ready');
});


/* ================= MANAGER ASSIGNMENT TABLE ================= */
db.query(`
CREATE TABLE IF NOT EXISTS Massignment (
  id INT AUTO_INCREMENT PRIMARY KEY,
  manager_id INT NOT NULL,
  assignment TEXT NOT NULL,
  assignedtoTL INT NOT NULL,
  assignedtoD INT NOT NULL,
  deadline DATE NOT NULL,
  status ENUM('assigned','completed') DEFAULT 'assigned',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (manager_id) REFERENCES users(userid)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  FOREIGN KEY (assignedtoTL) REFERENCES users(userid)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  FOREIGN KEY (assignedtoD) REFERENCES users(userid)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;
`, (err) => {
  if (err) console.error('❌ Massignment table error:', err);
  else console.log('✅ Massignment table ready');
});

/* ================= DEVELOPER TASK ENTRY ================= */
db.query(`
CREATE TABLE IF NOT EXISTS Dtaskentry (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  date DATE,
  task_id INT,
  description TEXT,
  timespent INT,
  completed BOOLEAN DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(userid)
    ON DELETE CASCADE,
  FOREIGN KEY (task_id) REFERENCES tasks(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;
`, err => {
  if (err) console.error('❌ Dtaskentry error:', err);
  else console.log('✅ Dtaskentry table ready');
});

/* ================= TEAM LEADER TASK ENTRY ================= */
db.query(`
CREATE TABLE IF NOT EXISTS TLtaskentry (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  date DATE,
  task_id INT,
  description TEXT,
  timespent INT,
  completed BOOLEAN DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(userid)
    ON DELETE CASCADE,
  FOREIGN KEY (task_id) REFERENCES tasks(id)
    ON DELETE CASCADE
) ENGINE=InnoDB;
`, err => {
  if (err) console.error('❌ TLtaskentry error:', err);
  else console.log('✅ TLtaskentry table ready');
});

/* ================= TEAM LEADER ASSIGNMENT TABLE ================= */
db.query(`
CREATE TABLE IF NOT EXISTS TLassignment (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tl_id INT NOT NULL,
  assignment TEXT NOT NULL,
  assignedto INT NOT NULL,
  deadline DATE NOT NULL,
  status ENUM('assigned','completed') DEFAULT 'assigned',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (tl_id) REFERENCES users(userid)
    ON DELETE CASCADE
    ON UPDATE CASCADE,

  FOREIGN KEY (assignedto) REFERENCES users(userid)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;
`, (err) => {
  if (err) console.error('❌ TLassignment table error:', err);
  else console.log('✅ TLassignment table ready');
});

// 🔹 Add status column safely (runs only if column not exists)
db.query(`
  ALTER TABLE users
  ADD COLUMN status ENUM('active','inactive') DEFAULT 'active'
`, err => {
  if (err && !err.message.includes('Duplicate column')) {
    console.error('❌ Status column error:', err);
  } else {
    console.log('✅ Status column ready');
  }
});


module.exports = db;
