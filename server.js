const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
require('dotenv').config();
const db = require('./db'); 


const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: 'http://127.0.0.1:5500', credentials: true }));
app.use(express.json());

// Register route
app.post('/register', async (req, res) => {
  const { name, email, password, role, manager_id, teamleader_id } = req.body;


  if (!name || !email || !password || !role) {
    return res.json({ success: false, message: 'All fields are required!' });
  }

  // 🔍 Check if user already exists (by name OR email)
  db.query(
    'SELECT userid FROM users WHERE name = ? OR email = ?',
    [name, email],
    async (err, rows) => {
      if (err) {
        return res.json({ success: false, message: 'Database error!' });
      }

      if (rows.length > 0) {
        return res.json({
          success: false,
          message: 'User with this name or email already exists!'
        });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      db.query(
        'INSERT INTO users (name, email, password, role, status) VALUES (?, ?, ?, ?, "active")',
        [name, email, hashedPassword, role],
        err => {
          if (err) {
            return res.json({ success: false, message: 'Database error!' });
          }
          res.json({ success: true });
        }
      );
    }
  );
});

// Login route
app.post('/login', (req, res) => {
  const { name, password } = req.body;

  if (!name || !password) {
    return res.json({ success: false, message: 'Name and password are required!' });
  }

  db.query(
    'SELECT * FROM users WHERE name = ?',
    [name],
    async (err, results) => {
      if (err) {
        console.error('DB Error:', err);
        return res.json({ success: false, message: 'Database error!' });
      }

      if (results.length === 0) {
        return res.json({ success: false, message: 'User not found!' });
      }

      const user = results[0];
      const passwordMatch = await bcrypt.compare(password, user.password);

      if (!passwordMatch) {
        return res.json({ success: false, message: 'Incorrect password!' });
      }

      // Determine role-based dashboard URL
      let redirectUrl = '/index.html';
      if (user.role === 'developer') redirectUrl = '/developer-dashboard.html';
      else if (user.role === 'teamleader') redirectUrl = '/teamleader-dashboard.html';
      else if (user.role === 'manager') redirectUrl = '/manager-dashboard.html';
      else if (user.role === 'admin') redirectUrl = '/admin-dashboard.html';

      // Keep your welcome message flow and add redirectUrl
      return res.json({
        success: true,
        message: `Welcome ${user.role}!`,
        role: user.role,
        userid: user.userid,
        name: user.name,
        redirectUrl // Added for frontend redirection
      });
    }
  );
});

// Create task - MANAGER ONLY
app.post('/create-task', (req, res) => {
  const { projectname, tasks, deadline, priority, role } = req.body;

  // Role protection
  if (role !== 'manager') {
    return res.json({ success: false, message: 'Access denied! Managers only.' });
  }

  if (!projectname || !tasks || !deadline || !priority) {
    return res.json({ success: false, message: 'All fields are required!' });
  }

  db.query(
    'INSERT INTO tasks (projectname, tasks, deadline, priority) VALUES (?, ?, ?, ?)',
    [projectname, tasks, deadline, priority],
    (err, result) => {
      if (err) {
        console.error(err);
        return res.json({ success: false, message: 'Database error!' });
      }
      return res.json({ success: true, message: 'Task created successfully!' });
    }
  );
});

// Get all Team Leaders (for dropdown)
app.get('/users/teamleaders', (req, res) => {
  db.query(
    "SELECT userid, name FROM users WHERE role = 'teamleader' AND status='active'",
    (err, results) => {
      if (err) {
        console.error(err);
        return res.json({ success: false });
      }
      res.json({ success: true, users: results });
    }
  );
});

// Get all Developers (for dropdown)
app.get('/users/developers', (req, res) => {
  db.query(
    "SELECT userid, name FROM users WHERE role = 'developer'AND status='active'",
    (err, results) => {
      if (err) {
        console.error(err);
        return res.json({ success: false });
      }
      res.json({ success: true, users: results });
    }
  );
});

// Create Assignment (Manager only)
app.post('/assignment/create', (req, res) => {
  const { manager_id, assignment, assignedtoTL, assignedtoD, deadline, role } = req.body;

  // Role protection
  if (role !== 'manager') {
    return res.json({ success: false, message: 'Access denied!' });
  }

  if (!manager_id || !assignment || !assignedtoTL || !assignedtoD || !deadline) {
    return res.json({ success: false, message: 'All fields are required!' });
  }

  db.query(
    `INSERT INTO Massignment 
     (manager_id, assignment, assignedtoTL, assignedtoD, deadline)
     VALUES (?, ?, ?, ?, ?)`,
    [manager_id, assignment, assignedtoTL, assignedtoD, deadline],
    (err) => {
      if (err) {
        console.error(err);
        return res.json({ success: false, message: 'Database error!' });
      }
      res.json({ success: true, message: 'Assignment created successfully!' });
    }
  );
});

// Get all projects (for task dropdown)
app.get('/projects', (req, res) => {
  db.query('SELECT projectname FROM project', (err, results) => {
    if (err) {
      console.error(err);
      return res.json({ success: false });
    }
    res.json({
      success: true,
      projects: results
    });
  });
});

// Get all tasks (for task-entry dropdown)
app.get('/tasks', (req, res) => {
  db.query(
    'SELECT id, tasks FROM tasks',
    (err, results) => {
      if (err) {
        console.error(err);
        return res.json({ success: false });
      }
      res.json({ success: true, tasks: results });
    }
  );
});

//taskentry
app.post('/task-entry', (req, res) => {
  const { userid, role, date, task_id, description, timespent,completed } = req.body;

  if (!userid || !role || !date || !task_id || !description || !timespent) {
    return res.json({ success: false, message: 'All fields required' });
  }

  let table = '';

  if (role === 'developer') table = 'Dtaskentry';
  else if (role === 'teamleader') table = 'TLtaskentry';
  else return res.json({ success: false, message: 'Access denied' });

  db.query(
  `INSERT INTO ${table} (user_id, date, task_id, description, timespent, completed)
   VALUES (?, ?, ?, ?, ?, ?)`,
  [userid, date, task_id, description, timespent, completed ? 1 : 0],
    err => {
      if (err) {
        console.error(err);
        return res.json({ success: false, message: 'Database error' });
      }
      res.json({ success: true, message: 'Task entry saved successfully!' });
    }
  );
});

// Create Assignment (TEAM LEADER ONLY)
app.post('/tl-assignment/create', (req, res) => {
  const { tl_id, assignment, assignedto, deadline } = req.body;

  if (!tl_id || !assignment || !assignedto || !deadline) {
    return res.json({ success: false, message: 'All fields are required!' });
  }

  db.query(
    `INSERT INTO TLassignment (tl_id, assignment, assignedto, deadline, status)
     VALUES (?, ?, ?, ?, 'assigned')`,
    [tl_id, assignment, assignedto, deadline],
    (err) => {
      if (err) {
        console.error(err);
        return res.json({ success: false, message: 'Database error!' });
      }
      res.json({ success: true, message: 'Task assigned successfully' });
    }
  );
});


// Get completed tasks for developer
app.get('/developer/completed-tasks/:userid', async (req, res) => {
  const { userid } = req.params;

  try {
    const [tasks] = await db.promise().query(`
      SELECT 
        d.date,
        t.tasks,
        d.description,
        d.timespent
      FROM Dtaskentry d
      JOIN tasks t ON d.task_id = t.id
      WHERE d.user_id = ?
        AND d.completed = 1
    `, [userid]);

    res.json({ success: true, tasks });
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
});

// Get assigned tasks for developer (CORRECT)
app.get('/developer/assigned-tasks/:userid', (req, res) => {
  const { userid } = req.params;

  db.query(
    `SELECT d.assignment, u.name AS assignedby, d.deadline
     FROM Ddailyassign d
     JOIN users u ON d.assignedby = u.userid
     WHERE d.developer_id = ?`,
    [userid],
    (err, results) => {
      if (err) {
        console.error(err);
        return res.json({ success: false });
      }
      res.json({ success: true, tasks: results });
    }
  );
});

app.get('/teamleader/completed-tasks/:userid', async (req, res) => {
  const { userid } = req.params;

  const [tasks] = await db.promise().query(`
    SELECT 
      tl.date,
      t.tasks,
      tl.description,
      tl.timespent
    FROM TLtaskentry tl
    JOIN tasks t ON tl.task_id = t.id
    WHERE tl.user_id = ?
      AND tl.completed = 1
  `, [userid]);

  res.json({ success: true, tasks });
});

app.get('/teamleader/assigned-tasks/:userid', (req, res) => {
  const { userid } = req.params;

  db.query(
    `SELECT a.assignment, u.name AS assignedby, a.deadline
     FROM TLdailyassign a
     JOIN users u ON a.assignedby = u.userid
     WHERE a.teamleader_id = ?`,
    [userid],
    (err, rows) => {
      if (err) return res.json({ success: false });
      res.json({ success: true, tasks: rows });
    }
  );
});

app.get('/teamleader/developers/assigned-tasks/:tlid', (req, res) => {
  const { tlid } = req.params;

  db.query(
    `SELECT u.name, a.assignment, a.deadline
     FROM Ddailyassign a
     JOIN users u ON a.developer_id = u.userid
     WHERE a.assignedby = ?`,
    [tlid],
    (err, rows) => {
      if (err) return res.json({ success: false });
      res.json({ success: true, tasks: rows });
    }
  );
});

app.get('/teamleader/developers/completed-tasks/:userid', async (req, res) => {
  try {
    const [tasks] = await db.promise().query(`
      SELECT 
        u.name,
        d.date,
        t.tasks,
        d.timespent
      FROM Dtaskentry d
      JOIN users u ON d.user_id = u.userid
      JOIN tasks t ON d.task_id = t.id
      WHERE d.completed = 1
    `);

    res.json({ success: true, tasks });
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
});


app.get('/manager/completed-tasks', async (req, res) => {
  try {
    const [devTasks] = await db.promise().query(`
      SELECT 
        u.name AS username,
        'Developer' AS role,
        d.date,
        t.tasks,
        d.timespent
      FROM Dtaskentry d
      JOIN users u ON d.user_id = u.userid
      JOIN tasks t ON d.task_id = t.id
      WHERE d.completed = 1
    `);

    const [tlTasks] = await db.promise().query(`
      SELECT 
        u.name AS username,
        'Team Leader' AS role,
        tl.date,
        t.tasks,
        tl.timespent
      FROM TLtaskentry tl
      JOIN users u ON tl.user_id = u.userid
      JOIN tasks t ON tl.task_id = t.id
      WHERE tl.completed = 1
    `);

    res.json({
      success: true,
      tasks: [...devTasks, ...tlTasks]
    });
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
});

app.get('/manager/assigned-developers/:mid', (req, res) => {

  db.query(
    `SELECT 
        u.name,
        a.assignment,
        a.deadline
     FROM Ddailyassign a
     JOIN users u ON a.developer_id = u.userid
     WHERE a.assignedby = ?`,
    [req.params.mid],
    (err, rows) => {
      if (err) return res.json({ success: false });
      res.json({ success: true, tasks: rows });
    }
  );
});

app.get('/manager/assigned-teamleaders/:mid', (req, res) => {

  db.query(
    `SELECT 
        u.name,
        u.status='active'
        a.assignment,
        a.deadline
     FROM TLdailyassign a
     JOIN users u ON a.teamleader_id = u.userid
     WHERE a.assignedby = ?`,
    [req.params.mid],
    (err, rows) => {
      if (err) return res.json({ success: false });
      res.json({ success: true, tasks: rows });
    }
  );
});


// 2️⃣ Admin → All Assignments (Dev + TL)
app.get('/admin/all-assignments', (req, res) => {
  const devAssign = `
    SELECT u.name AS assignee, 'Developer' AS role, a.assignment, a.deadline, au.name AS assignedBy
    FROM Ddailyassign a
    JOIN users u ON a.developer_id = u.userid
    JOIN users au ON a.assignedby = au.userid
  `;
  const tlAssign = `
    SELECT u.name AS assignee, 'Team Leader' AS role, a.assignment, a.deadline, au.name AS assignedBy
    FROM TLdailyassign a
    JOIN users u ON a.teamleader_id = u.userid
    JOIN users au ON a.assignedby = au.userid
  `;
  db.query(`${devAssign} UNION ALL ${tlAssign} ORDER BY deadline DESC`, (err, rows) => {
    if(err) return res.json({success:false});
    res.json({success:true, tasks: rows});
  });
});

// Admin → All Tasks Assigned by Managers & Team Leaders
app.get('/admin/all-tasks-assigned', (req, res) => {
  // Tasks assigned by Managers to Developers
  const managerAssignDev = `
    SELECT 
      m.name AS assignedBy,
      'Manager' AS assignerRole,
      u.name AS assignee,
      'Developer' AS assigneeRole,
      a.assignment,
      a.deadline
    FROM massignment a
    JOIN users m ON a.manager_id = m.userid
    JOIN users u ON a.assignedtoD = u.userid
    WHERE a.assignedtoD IS NOT NULL
  `;

  // Tasks assigned by Managers to Team Leaders
  const managerAssignTL = `
    SELECT 
      m.name AS assignedBy,
      'Manager' AS assignerRole,
      u.name AS assignee,
      'Team Leader' AS assigneeRole,
      a.assignment,
      a.deadline
    FROM massignment a
    JOIN users m ON a.manager_id = m.userid
    JOIN users u ON a.assignedtoTL = u.userid
    WHERE a.assignedtoTL IS NOT NULL
  `;

  // Tasks assigned by Team Leaders (tlassignment)
  const tlAssign = `
    SELECT 
      tl.name AS assignedBy,
      'Team Leader' AS assignerRole,
      u.name AS assignee,
      'Developer' AS assigneeRole,
      a.assignment,
      a.deadline
    FROM tlassignment a
    JOIN users tl ON a.tl_id = tl.userid
    JOIN users u ON a.assignedto = u.userid
  `;

  // Combine all assignments
  db.query(`${managerAssignDev} UNION ALL ${managerAssignTL} UNION ALL ${tlAssign} ORDER BY deadline DESC`, (err, rows) => {
    if (err) return res.json({ success: false, error: err });
    res.json({ success: true, tasks: rows });
  });
});
app.get('/admin/users', (req, res) => {
  db.query(
    'SELECT userid, name, email, role, status FROM users',
    (err, rows) => {
      if (err) return res.json({ success: false });
      res.json({ success: true, users: rows });
    }
  );
});

app.put('/admin/user-status', (req, res) => {
  const { userid, status } = req.body;

  if (!userid || !status) {
    return res.json({ success: false });
  }

  db.query(
    'UPDATE users SET status = ? WHERE userid = ?',
    [status, userid],
    err => {
      if (err) return res.json({ success: false });
      res.json({ success: true });
    }
  );
});

app.get('/admin/managers', (req, res) => {
  db.query(
    "SELECT userid, name FROM users WHERE role = 'manager' AND status = 'active'",
    (err, rows) => {
      if (err) return res.json({ success: false });
      res.json({ success: true, users: rows });
    }
  );
});

app.get('/admin/teamleaders', (req, res) => {
  db.query(
    "SELECT userid, name FROM users WHERE role = 'teamleader' AND status = 'active'",
    (err, rows) => {
      if (err) return res.json({ success: false });
      res.json({ success: true, users: rows });
    }
  );
});

app.get('/admin/users-by-role/:role', (req, res) => {
  db.query(
    'SELECT userid, name FROM users WHERE role = ? AND status = "active"',
    [req.params.role],
    (err, rows) => {
      if (err) return res.json({ users: [] });
      res.json({ users: rows });
    }
  );
});

app.put('/admin/assign-user', (req, res) => {
  const { userid, teamleader_id, manager_id } = req.body;

  let sql = '';
  let values = [];

  if (teamleader_id) {
    sql = 'UPDATE users SET teamleader_id = ? WHERE userid = ?';
    values = [teamleader_id, userid];
  } else if (manager_id) {
    sql = 'UPDATE users SET manager_id = ? WHERE userid = ?';
    values = [manager_id, userid];
  }

  db.query(sql, values, err => {
    if (err) {
      console.error(err);
      return res.json({ success: false });
    }
    res.json({ success: true });
  });
});

app.post('/project/create', (req, res) => {
  const { projectname, deadline, priority, role, loguser } = req.body;

  if (!['admin', 'manager'].includes(role)) {
    return res.json({ success: false, message: 'Access denied' });
  }

  if (!projectname || !deadline || !priority || !loguser) {
    return res.json({ success: false, message: 'All fields required' });
  }

  db.query(
    `INSERT INTO project (projectname, deadline, priority, loguser)
     VALUES (?, ?, ?, ?)`,
    [projectname, deadline, priority, loguser],
    (err) => {
      if (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          return res.json({ success: false, message: 'Project already exists' });
        }
        return res.json({ success: false, message: 'Database error' });
      }

      res.json({ success: true, message: 'Project created successfully' });
    }
  );
});

app.post('/project/update', (req, res) => {
  const { projectname, deadline, priority, loguser } = req.body;

  if (!projectname || !deadline || !priority || !loguser) {
    return res.json({ success: false, message: 'All fields required' });
  }

  // 1️⃣ Get project details BEFORE update
  db.query(
    'SELECT id, deadline, priority FROM project WHERE projectname = ?',
    [projectname],
    (err, rows) => {
      if (err || rows.length === 0) {
        return res.json({ success: false, message: 'Project not found' });
      }

      const project = rows[0];

      // 2️⃣ Update project table
      db.query(
        'UPDATE project SET deadline = ?, priority = ? WHERE id = ?',
        [deadline, priority, project.id],
        (err2) => {
          if (err2) {
            return res.json({ success: false, message: 'Update failed' });
          }

          // 3️⃣ Insert into project_logs (AUDIT TRAIL)
          db.query(
            `INSERT INTO project_logs 
              (project_id, logtype, loguser,
               old_deadline, new_deadline,
               old_priority, new_priority)
             VALUES (?, 'UPDATE', ?, ?, ?, ?, ?)`,
            [
              project.id,
              loguser,
              project.deadline,
              deadline,
              project.priority,
              priority
            ],
            (err3) => {
              if (err3) {
                return res.json({ success: false, message: 'Log insert failed' });
              }

              res.json({ success: true, message: 'Project updated successfully' });
            }
          );
        }
      );
    }
  );
});


// Return all projects (for menu)
app.get('/project/list', (req, res) => {
  db.query('SELECT * FROM project ORDER BY id DESC', (err, results) => {
    if (err) return res.json([]);
    res.json(results);
  });
});

app.get('/admin/completed-tasks', async (req, res) => {
  try {
    const [devTasks] = await db.promise().query(`
      SELECT 
        u.name AS username,
        'Developer' AS role,
        d.date,
        t.tasks,
        d.timespent
      FROM Dtaskentry d
      JOIN users u ON d.user_id = u.userid
      JOIN tasks t ON d.task_id = t.id
      WHERE d.completed = 1
    `);

    const [tlTasks] = await db.promise().query(`
      SELECT 
        u.name AS username,
        'Team Leader' AS role,
        tl.date,
        t.tasks,
        tl.timespent
      FROM TLtaskentry tl
      JOIN users u ON tl.user_id = u.userid
      JOIN tasks t ON tl.task_id = t.id
      WHERE tl.completed = 1
    `);

    res.json({ devTasks, tlTasks });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get available developers for a team leader
app.get('/users/teamleader/:tlid/developers', (req, res) => {
  const { tlid } = req.params;

  db.query(`
    SELECT u.userid, u.name
    FROM users u
    WHERE u.role = 'developer'
     AND u.status='active'
      AND u.teamleader_id = ?
      AND u.userid NOT IN (
        SELECT assignedto
        FROM tlassignment
        WHERE status = 'assigned'
      )
  `, [tlid], (err, rows) => {
    if (err) {
      console.error(err);
      return res.json({ success: false });
    }
    res.json({ success: true, users: rows });
  });
});

app.put('/tl-assignment/complete', (req, res) => {
  const { userid } = req.body;

  db.query(
    `UPDATE TLassignment
     SET status = 'completed'
     WHERE assignedto = ?
       AND status = 'assigned'`,
    [userid],
    err => {
      if (err) {
        console.error(err);
        return res.json({ success: false });
      }
      res.json({ success: true });
    }
  );
});

app.get('/manager/report', (req, res) => {
  const { date } = req.query;

  const sql = `
    SELECT 
      u.userid,
      u.name,
      u.role,
      IFNULL(SUM(te.timespent), 0) AS totalHours,
      COUNT(te.id) AS completedTasks,
      (
        CASE 
          WHEN u.role = 'developer' THEN (
            SELECT COUNT(*) 
            FROM massignment m
            WHERE m.assignedtoD = u.userid AND m.status = 'assigned'
          )
          WHEN u.role = 'teamleader' THEN (
            SELECT COUNT(*) 
            FROM tlassignment t
            WHERE t.assignedto = u.userid AND t.status = 'assigned'
          )
          ELSE 0
        END
      ) AS pendingTasks
    FROM users u
    LEFT JOIN (
      SELECT id, user_id, timespent, date FROM Dtaskentry
      UNION ALL
      SELECT id, user_id, timespent, date FROM TLtaskentry
    ) te ON te.user_id = u.userid AND te.date = ?
    WHERE u.role IN ('developer','teamleader')
    GROUP BY u.userid, u.name, u.role
  `;

  db.query(sql, [date], (err, result) => {
    if (err) {
      console.error(err);
      return res.json({ success: false });
    }
    res.json({ success: true, data: result });
  });
});

app.get("/api/manager/work-hours", (req, res) => {
  const { start, end } = req.query;

  if (!start || !end) {
    return res.status(400).json({ message: "Start and end dates required" });
  }

  const sql = `
    SELECT 
      u.name AS employee,
      u.role,
      ROUND(SUM(x.timespent) / 60, 2) AS workingHours
    FROM (
      SELECT user_id, date, timespent FROM dtaskentry
      UNION ALL
      SELECT user_id, date, timespent FROM tltaskentry
    ) x
    JOIN users u ON u.userid = x.user_id
    WHERE x.date BETWEEN ? AND ?
    GROUP BY u.userid, u.name, u.role
  `;

  db.query(sql, [start, end], (err, results) => {
    if (err) {
      console.error("Weekly hours error:", err);
      return res.status(500).json({ message: "Database error" });
    }

    res.json(results);
  });
});



app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
