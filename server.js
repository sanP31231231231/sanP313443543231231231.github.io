/**
 * Сервер API + статика. Все изменения с сайта сохраняются в SQLite.
 * Запуск: npm run start  или  node server.js
 */
const express = require('express');
const path = require('path');
const fs = require('fs');
let multer;
try {
  multer = require('multer');
} catch (e) {
  console.error('Установите multer: npm install multer');
  process.exit(1);
}

let Database;
try {
  Database = require('better-sqlite3');
} catch (e) {
  console.error('Установите better-sqlite3: npm install better-sqlite3');
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3000;

// Папка с БД (рядом с server.js)
const DB_PATH = path.join(__dirname, 'database', 'cfith.db');
const SCHEMA_PATH = path.join(__dirname, 'database', 'schema.sql');
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const DOCS_UPLOAD_DIR = path.join(UPLOADS_DIR, 'documents');

// Инициализация БД
function initDb() {
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DOCS_UPLOAD_DIR)) fs.mkdirSync(DOCS_UPLOAD_DIR, { recursive: true });
  const db = new Database(DB_PATH);
  const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
  db.exec(schema);
  try {
    db.prepare('ALTER TABLE vacancies ADD COLUMN requirements TEXT').run();
  } catch (_) {}
  try {
    db.prepare('CREATE TABLE IF NOT EXISTS app_stats (key TEXT PRIMARY KEY, value TEXT)').run();
    db.prepare("INSERT OR IGNORE INTO app_stats (key, value) VALUES ('total_dismissed', '0')").run();
  } catch (_) {}
  try {
    db.prepare('CREATE TABLE IF NOT EXISTS dismissed_employees (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, surname TEXT, department TEXT, dismissed_at TEXT, reason TEXT)').run();
  } catch (_) {}
  try {
    db.prepare('ALTER TABLE dismissed_employees ADD COLUMN reason TEXT').run();
  } catch (_) {}
  try {
    db.prepare(`CREATE TABLE IF NOT EXISTS error_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      message TEXT NOT NULL,
      source TEXT,
      stack TEXT,
      url TEXT,
      user_agent TEXT,
      reported_by TEXT,
      resolved INTEGER DEFAULT 0,
      resolved_at TEXT,
      resolved_by TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    )`).run();
  } catch (_) {}
  try {
    db.prepare('ALTER TABLE error_logs ADD COLUMN reported_by TEXT').run();
  } catch (_) {}
  return db;
}

const db = initDb();

app.use(express.json());
app.use(express.static(__dirname));
app.use('/uploads', express.static(UPLOADS_DIR));

// Настройка загрузки файлов документов
const docsStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, DOCS_UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/[^\w\-]+/g, '_');
    cb(null, `${Date.now()}_${base}${ext}`);
  }
});
const uploadDocs = multer({ storage: docsStorage });

// ——— Сотрудники ———
app.get('/api/employees', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM employees ORDER BY id').all();
    res.json(rows.map(rowToEmployee));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/employees', (req, res) => {
  try {
    const d = req.body;
    const id = Date.now();
    db.prepare(`
      INSERT INTO employees (id, name, surname, patronymic, birth_date, position, department, email, phone, address, salary, hire_date, education, notes, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, d.name || '', d.surname || '', d.patronymic || null, d.birthDate || null, d.position || '', d.department || '', d.email || '', d.phone || '', d.address || null, d.salary ?? 0, d.hireDate || '', d.education || null, d.notes || null, new Date().toISOString(), new Date().toISOString());
    const row = db.prepare('SELECT * FROM employees WHERE id = ?').get(id);
    res.status(201).json(rowToEmployee(row));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put('/api/employees/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const d = req.body;
    db.prepare(`
      UPDATE employees SET name=?, surname=?, patronymic=?, birth_date=?, position=?, department=?, email=?, phone=?, address=?, salary=?, hire_date=?, education=?, notes=?, updated_at=?
      WHERE id=?
    `).run(d.name || '', d.surname || '', d.patronymic || null, d.birthDate || null, d.position || '', d.department || '', d.email || '', d.phone || '', d.address || null, d.salary ?? 0, d.hireDate || '', d.education || null, d.notes || null, new Date().toISOString(), id);
    const row = db.prepare('SELECT * FROM employees WHERE id = ?').get(id);
    if (!row) return res.status(404).json({ error: 'Not found' });
    res.json(rowToEmployee(row));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/employees/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const reason = (req.body && req.body.reason != null) ? String(req.body.reason).trim() : '';
    const row = db.prepare('SELECT name, surname, department FROM employees WHERE id = ?').get(id);
    if (row) {
      db.prepare('INSERT INTO dismissed_employees (name, surname, department, dismissed_at, reason) VALUES (?, ?, ?, ?, ?)').run(row.name || '', row.surname || '', row.department || '', new Date().toISOString(), reason || null);
    }
    db.prepare('DELETE FROM employees WHERE id = ?').run(id);
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

function rowToEmployee(r) {
  if (!r) return null;
  return {
    id: r.id,
    name: r.name,
    surname: r.surname,
    patronymic: r.patronymic,
    birthDate: r.birth_date,
    position: r.position,
    department: r.department,
    email: r.email,
    phone: r.phone,
    address: r.address,
    salary: r.salary,
    hireDate: r.hire_date,
    education: r.education,
    notes: r.notes,
    createdAt: r.created_at,
    updatedAt: r.updated_at
  };
}

// ——— Пользователи (users) ———
app.get('/api/users', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM users ORDER BY id').all();
    res.json(rows.map(rowToUser));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/users', (req, res) => {
  try {
    const d = req.body;
    const id = Date.now();
    db.prepare(`
      INSERT INTO users (id, name, email, password, role, employee_id, created_at, last_login)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, d.name || '', (d.email || '').toLowerCase().trim(), d.password || '', d.role || 'worker', d.employeeId || null, new Date().toISOString(), null);
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    res.status(201).json(rowToUser(row));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put('/api/users/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const d = req.body;
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    if (!row) return res.status(404).json({ error: 'Not found' });
    const email = (d.email !== undefined ? d.email : row.email).toString().toLowerCase().trim();
    const password = d.password !== undefined && String(d.password).trim().length >= 6 ? d.password : row.password;
    db.prepare('UPDATE users SET name=?, email=?, password=?, role=?, employee_id=? WHERE id=?')
      .run(d.name !== undefined ? d.name : row.name, email, password, d.role !== undefined ? d.role : row.role, d.employeeId !== undefined ? d.employeeId : row.employee_id, id);
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    res.json(rowToUser(updated));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/users/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM users WHERE id = ?').run(Number(req.params.id));
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

function rowToUser(r) {
  if (!r) return null;
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    password: r.password,
    role: r.role || 'user',
    employeeId: r.employee_id,
    createdAt: r.created_at,
    lastLogin: r.last_login
  };
}

// ——— Справочники: должности и отделы ———
app.get('/api/references', (req, res) => {
  try {
    const positions = db.prepare('SELECT name FROM ref_positions ORDER BY name').all().map(r => r.name);
    const departments = db.prepare('SELECT name FROM ref_departments ORDER BY name').all().map(r => r.name);
    res.json({ positions, departments });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/references/positions', (req, res) => {
  try {
    const name = (req.body.name || '').toString().trim();
    if (!name) return res.status(400).json({ error: 'name required' });
    db.prepare('INSERT OR IGNORE INTO ref_positions (name) VALUES (?)').run(name);
    const list = db.prepare('SELECT name FROM ref_positions ORDER BY name').all().map(r => r.name);
    res.json(list);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/references/departments', (req, res) => {
  try {
    const name = (req.body.name || '').toString().trim();
    if (!name) return res.status(400).json({ error: 'name required' });
    db.prepare('INSERT OR IGNORE INTO ref_departments (name) VALUES (?)').run(name);
    const list = db.prepare('SELECT name FROM ref_departments ORDER BY name').all().map(r => r.name);
    res.json(list);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/references/positions/:name', (req, res) => {
  try {
    db.prepare('DELETE FROM ref_positions WHERE name = ?').run(decodeURIComponent(req.params.name));
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/references/departments/:name', (req, res) => {
  try {
    db.prepare('DELETE FROM ref_departments WHERE name = ?').run(decodeURIComponent(req.params.name));
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ——— Вакансии ———
app.get('/api/vacancies', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM vacancies ORDER BY id').all();
    res.json(rows.map(rowToVacancy));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/vacancies', (req, res) => {
  try {
    const d = req.body;
    const id = Date.now();
    db.prepare(`
      INSERT INTO vacancies (id, title, department, salary_from, salary_to, requirements, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, d.title || '', d.department || '', d.salaryFrom ?? null, d.salaryTo ?? null, d.requirements || null, new Date().toISOString(), new Date().toISOString());
    const row = db.prepare('SELECT * FROM vacancies WHERE id = ?').get(id);
    res.status(201).json(rowToVacancy(row));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put('/api/vacancies/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const d = req.body;
    db.prepare(`
      UPDATE vacancies SET title=?, department=?, salary_from=?, salary_to=?, requirements=?, updated_at=? WHERE id=?
    `).run(d.title || '', d.department || '', d.salaryFrom ?? null, d.salaryTo ?? null, d.requirements !== undefined ? d.requirements : null, new Date().toISOString(), id);
    const row = db.prepare('SELECT * FROM vacancies WHERE id = ?').get(id);
    if (!row) return res.status(404).json({ error: 'Not found' });
    res.json(rowToVacancy(row));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/vacancies/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM vacancy_responses WHERE vacancy_id = ?').run(Number(req.params.id));
    db.prepare('DELETE FROM vacancies WHERE id = ?').run(Number(req.params.id));
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

function rowToVacancy(r) {
  if (!r) return null;
  return {
    id: r.id,
    title: r.title,
    department: r.department,
    salaryFrom: r.salary_from,
    salaryTo: r.salary_to,
    requirements: r.requirements != null ? r.requirements : '',
    createdAt: r.created_at,
    updatedAt: r.updated_at
  };
}

// ——— Отклики на вакансии ———
app.get('/api/vacancy-responses', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM vacancy_responses ORDER BY id').all();
    res.json(rows.map(rowToVacancyResponse));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/vacancy-responses', (req, res) => {
  try {
    const d = req.body;
    const id = Date.now();
    db.prepare(`
      INSERT INTO vacancy_responses (id, vacancy_id, applicant_name, applicant_email, applicant_phone, cover_message, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, d.vacancyId, d.applicantName || null, d.applicantEmail || null, d.applicantPhone || null, d.coverMessage || null, d.status || 'pending', d.createdAt || new Date().toISOString(), new Date().toISOString());
    const row = db.prepare('SELECT * FROM vacancy_responses WHERE id = ?').get(id);
    res.status(201).json(rowToVacancyResponse(row));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put('/api/vacancy-responses/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const d = req.body;
    db.prepare(`
      UPDATE vacancy_responses SET status=?, updated_at=? WHERE id=?
    `).run(d.status || 'pending', new Date().toISOString(), id);
    const row = db.prepare('SELECT * FROM vacancy_responses WHERE id = ?').get(id);
    if (!row) return res.status(404).json({ error: 'Not found' });
    res.json(rowToVacancyResponse(row));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

function rowToVacancyResponse(r) {
  if (!r) return null;
  return {
    id: r.id,
    vacancyId: r.vacancy_id,
    applicantName: r.applicant_name,
    applicantEmail: r.applicant_email,
    applicantPhone: r.applicant_phone,
    coverMessage: r.cover_message,
    status: r.status,
    createdAt: r.created_at,
    updatedAt: r.updated_at
  };
}

// ——— Слёты ———
app.get('/api/flights', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM flights ORDER BY id').all();
    res.json(rows.map(rowToFlight));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/flights', (req, res) => {
  try {
    const d = req.body;
    const id = Date.now();
    db.prepare(`
      INSERT INTO flights (id, title, date, place, description, created_at, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, d.title || '', d.date || null, d.place || null, d.description || null, new Date().toISOString(), d.createdBy || '');
    const row = db.prepare('SELECT * FROM flights WHERE id = ?').get(id);
    res.status(201).json(rowToFlight(row));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/flights/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    db.prepare('DELETE FROM invitations WHERE flight_id = ?').run(id);
    db.prepare('DELETE FROM flight_assignments WHERE flight_id = ?').run(id);
    db.prepare('DELETE FROM flights WHERE id = ?').run(id);
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

function rowToFlight(r) {
  if (!r) return null;
  return {
    id: r.id,
    title: r.title,
    date: r.date,
    place: r.place,
    description: r.description,
    createdAt: r.created_at,
    createdBy: r.created_by
  };
}

// ——— Приглашения ———
app.get('/api/invitations', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM invitations ORDER BY id').all();
    res.json(rows.map(r => ({
      id: r.id,
      flightId: r.flight_id,
      flightTitle: r.flight_title,
      flightDate: r.flight_date,
      place: r.place,
      message: r.message,
      read: !!r.read_flag,
      createdAt: r.created_at
    })));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/invitations', (req, res) => {
  try {
    const d = req.body;
    const id = Date.now();
    db.prepare(`
      INSERT INTO invitations (id, flight_id, flight_title, flight_date, place, message, read_flag, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, d.flightId, d.flightTitle || null, d.flightDate || null, d.place || null, d.message || null, d.read ? 1 : 0, new Date().toISOString());
    const row = db.prepare('SELECT * FROM invitations WHERE id = ?').get(id);
    res.status(201).json({
      id: row.id,
      flightId: row.flight_id,
      flightTitle: row.flight_title,
      flightDate: row.flight_date,
      place: row.place,
      message: row.message,
      read: !!row.read_flag,
      createdAt: row.created_at
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.put('/api/invitations/:id/read', (req, res) => {
  try {
    const id = Number(req.params.id);
    db.prepare('UPDATE invitations SET read_flag = 1 WHERE id = ?').run(id);
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ——— Назначения на слёты ———
app.get('/api/flight-assignments', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM flight_assignments ORDER BY id').all();
    res.json(rows.map(r => ({
      id: r.id,
      flightId: r.flight_id,
      employeeId: r.employee_id,
      employeeName: r.employee_name,
      createdAt: r.created_at
    })));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/flight-assignments', (req, res) => {
  try {
    const d = req.body;
    const id = Date.now();
    db.prepare(`
      INSERT INTO flight_assignments (id, flight_id, employee_id, employee_name, created_at)
      VALUES (?, ?, ?, ?, ?)
    `).run(id, d.flightId, d.employeeId, d.employeeName || null, new Date().toISOString());
    res.status(201).json({ id, ...d, createdAt: new Date().toISOString() });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/flight-assignments/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM flight_assignments WHERE id = ?').run(Number(req.params.id));
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ——— Отгулы и отпуска ———
app.get('/api/leaves', (req, res) => {
  try {
    const rows = db.prepare('SELECT * FROM leaves ORDER BY id').all();
    res.json(rows.map(r => ({
      id: r.id,
      employeeId: r.employee_id,
      employeeName: r.employee_name,
      type: r.type,
      dateFrom: r.date_from,
      dateTo: r.date_to,
      comment: r.comment,
      createdAt: r.created_at
    })));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/leaves', (req, res) => {
  try {
    const d = req.body;
    const id = Date.now();
    db.prepare(`
      INSERT INTO leaves (id, employee_id, employee_name, type, date_from, date_to, comment, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(id, d.employeeId, d.employeeName || null, d.type || 'отгул', d.dateFrom || '', d.dateTo || '', d.comment || null, new Date().toISOString());
    res.status(201).json({
      id,
      employeeId: d.employeeId,
      employeeName: d.employeeName,
      type: d.type || 'отгул',
      dateFrom: d.dateFrom,
      dateTo: d.dateTo,
      comment: d.comment,
      createdAt: new Date().toISOString()
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/leaves/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM leaves WHERE id = ?').run(Number(req.params.id));
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ——— Документы сотрудников ———
app.get('/api/employees/:id/documents', (req, res) => {
  try {
    const employeeId = Number(req.params.id);
    const rows = db.prepare('SELECT id, employee_id, title, description, url, created_at FROM employee_documents WHERE employee_id = ? ORDER BY created_at DESC, id DESC').all(employeeId);
    res.json(rows.map(r => ({
      id: r.id,
      employeeId: r.employee_id,
      title: r.title,
      description: r.description || '',
      url: r.url || '',
      createdAt: r.created_at
    })));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/employees/:id/documents', (req, res) => {
  try {
    const employeeId = Number(req.params.id);
    const { title, description, url } = req.body || {};
    const t = (title || '').toString().trim();
    if (!t) return res.status(400).json({ error: 'title required' });
    const id = Date.now();
    const createdAt = new Date().toISOString();
    db.prepare('INSERT INTO employee_documents (id, employee_id, title, description, url, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
      id,
      employeeId,
      t,
      description != null ? String(description) : null,
      url != null ? String(url) : null,
      createdAt
    );
    res.status(201).json({
      id,
      employeeId,
      title: t,
      description: description || '',
      url: url || '',
      createdAt
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/employees/:id/documents/upload', uploadDocs.single('file'), (req, res) => {
  try {
    const employeeId = Number(req.params.id);
    const { title, description } = req.body || {};
    const t = (title || '').toString().trim();
    if (!t) return res.status(400).json({ error: 'title required' });
    if (!req.file) return res.status(400).json({ error: 'file required' });
    const id = Date.now();
    const createdAt = new Date().toISOString();
    const relPath = '/uploads/documents/' + req.file.filename;
    db.prepare('INSERT INTO employee_documents (id, employee_id, title, description, url, created_at) VALUES (?, ?, ?, ?, ?, ?)').run(
      id,
      employeeId,
      t,
      description != null ? String(description) : null,
      relPath,
      createdAt
    );
    res.status(201).json({
      id,
      employeeId,
      title: t,
      description: description || '',
      url: relPath,
      createdAt
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/documents/:id', (req, res) => {
  try {
    db.prepare('DELETE FROM employee_documents WHERE id = ?').run(Number(req.params.id));
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.patch('/api/documents/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const row = db.prepare('SELECT id, employee_id, title, description, url, created_at FROM employee_documents WHERE id = ?').get(id);
    if (!row) return res.status(404).json({ error: 'Not found' });

    const body = req.body || {};
    const newTitle = body.title !== undefined ? String(body.title || '').trim() : (row.title || '');
    if (!newTitle) return res.status(400).json({ error: 'title required' });
    const newDescription = body.description !== undefined ? (body.description != null ? String(body.description) : null) : row.description;

    db.prepare('UPDATE employee_documents SET title = ?, description = ? WHERE id = ?').run(
      newTitle,
      newDescription,
      id
    );

    res.json({
      id: row.id,
      employeeId: row.employee_id,
      title: newTitle,
      description: newDescription || '',
      url: row.url || '',
      createdAt: row.created_at
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Проверка доступности API (для фронта)
app.get('/api/dismissed', (req, res) => {
  try {
    const rows = db.prepare('SELECT name, surname, department, dismissed_at, reason FROM dismissed_employees ORDER BY dismissed_at DESC').all();
    res.json(rows.map(r => ({ name: r.name, surname: r.surname, department: r.department, dismissedAt: r.dismissed_at, reason: r.reason || '' })));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/stats', (req, res) => {
  try {
    const row = db.prepare("SELECT value FROM app_stats WHERE key = 'total_dismissed'").get();
    const totalDismissed = row ? parseInt(row.value, 10) || 0 : 0;
    res.json({ totalDismissed });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/stats', (req, res) => {
  try {
    const totalDismissed = parseInt(req.body.totalDismissed, 10);
    if (isNaN(totalDismissed) || totalDismissed < 0) return res.status(400).json({ error: 'totalDismissed required' });
    db.prepare("INSERT OR REPLACE INTO app_stats (key, value) VALUES ('total_dismissed', ?)").run(String(totalDismissed));
    res.json({ totalDismissed });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ——— Журнал ошибок (для администратора) ———
app.get('/api/errors', (req, res) => {
  try {
    const resolved = req.query.resolved;
    let sql = 'SELECT id, message, source, stack, url, user_agent, reported_by, resolved, resolved_at, resolved_by, created_at FROM error_logs';
    const params = [];
    if (resolved === '0' || resolved === '1') {
      sql += ' WHERE resolved = ?';
      params.push(parseInt(resolved, 10));
    }
    sql += ' ORDER BY created_at DESC LIMIT 500';
    const rows = db.prepare(sql).all(...params);
    res.json(rows.map(r => ({
      id: r.id,
      message: r.message,
      source: r.source || '',
      stack: r.stack || '',
      url: r.url || '',
      userAgent: r.user_agent || '',
      reportedBy: r.reported_by || null,
      resolved: !!r.resolved,
      resolvedAt: r.resolved_at || null,
      resolvedBy: r.resolved_by || null,
      createdAt: r.created_at
    })));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/errors', (req, res) => {
  try {
    const { message, source, stack, url, userAgent, reportedBy } = req.body || {};
    const msg = (message != null) ? String(message).trim() : '';
    if (!msg) return res.status(400).json({ error: 'message required' });
    const info = db.prepare(
      'INSERT INTO error_logs (message, source, stack, url, user_agent, reported_by) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(
      msg,
      source != null ? String(source).substring(0, 500) : null,
      stack != null ? String(stack).substring(0, 4000) : null,
      url != null ? String(url).substring(0, 500) : null,
      userAgent != null ? String(userAgent).substring(0, 500) : null,
      reportedBy != null ? String(reportedBy).substring(0, 255) : null
    );
    res.status(201).json({ id: info.lastInsertRowid });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.patch('/api/errors/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const { resolved, resolvedBy } = req.body || {};
    const now = new Date().toISOString();
    const resolvedVal = resolved === true || resolved === 1 ? 1 : 0;
    db.prepare(
      'UPDATE error_logs SET resolved = ?, resolved_at = ?, resolved_by = ? WHERE id = ?'
    ).run(resolvedVal, resolvedVal ? now : null, (resolvedBy != null ? String(resolvedBy) : null) || null, id);
    res.json({ id, resolved: !!resolvedVal });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.delete('/api/errors/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    db.prepare('DELETE FROM error_logs WHERE id = ?').run(id);
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get('/api/ping', (req, res) => {
  res.json({ ok: true, db: 'sqlite' });
});

// Скачивание файла SQLite (резервная копия БД)
app.get('/api/backup/database', (req, res) => {
  try {
    if (!fs.existsSync(DB_PATH)) {
      return res.status(404).json({ error: 'Файл базы не найден' });
    }
    const stat = fs.statSync(DB_PATH);
    const name = 'cfith-backup-' + new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19) + '.db';
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', 'attachment; filename="' + name + '"');
    res.setHeader('Content-Length', stat.size);
    fs.createReadStream(DB_PATH).pipe(res);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.listen(PORT, () => {
  console.log('Сервер запущен: http://localhost:' + PORT);
  console.log('Данные сайта сохраняются в SQL: ' + DB_PATH);
});
