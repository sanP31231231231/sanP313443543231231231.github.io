-- Схема БД для учёта сотрудников ЛДПР (SQLite)
-- При изменении данных на сайте они автоматически сохраняются здесь

-- Пользователи (вход в систему, роли)
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT DEFAULT 'user',
  employee_id INTEGER,
  created_at TEXT,
  last_login TEXT
);

-- Сотрудники
CREATE TABLE IF NOT EXISTS employees (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  surname TEXT NOT NULL,
  patronymic TEXT,
  birth_date TEXT,
  position TEXT NOT NULL,
  department TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT,
  salary INTEGER NOT NULL,
  hire_date TEXT NOT NULL,
  education TEXT,
  notes TEXT,
  created_at TEXT,
  updated_at TEXT
);

-- Справочник должностей
CREATE TABLE IF NOT EXISTS ref_positions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);

-- Справочник отделов
CREATE TABLE IF NOT EXISTS ref_departments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE
);

-- Вакансии
CREATE TABLE IF NOT EXISTS vacancies (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  department TEXT NOT NULL,
  salary_from INTEGER,
  salary_to INTEGER,
  requirements TEXT,
  created_at TEXT,
  updated_at TEXT
);

-- Отклики на вакансии
CREATE TABLE IF NOT EXISTS vacancy_responses (
  id INTEGER PRIMARY KEY,
  vacancy_id INTEGER NOT NULL,
  applicant_name TEXT,
  applicant_email TEXT,
  applicant_phone TEXT,
  cover_message TEXT,
  status TEXT DEFAULT 'pending',
  created_at TEXT,
  updated_at TEXT,
  FOREIGN KEY (vacancy_id) REFERENCES vacancies(id)
);

-- Слёты
CREATE TABLE IF NOT EXISTS flights (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  date TEXT,
  place TEXT,
  description TEXT,
  created_at TEXT,
  created_by TEXT
);

-- Приглашения на слёты
CREATE TABLE IF NOT EXISTS invitations (
  id INTEGER PRIMARY KEY,
  flight_id INTEGER NOT NULL,
  flight_title TEXT,
  flight_date TEXT,
  place TEXT,
  message TEXT,
  read_flag INTEGER DEFAULT 0,
  created_at TEXT,
  FOREIGN KEY (flight_id) REFERENCES flights(id)
);

-- Назначения сотрудников на слёты
CREATE TABLE IF NOT EXISTS flight_assignments (
  id INTEGER PRIMARY KEY,
  flight_id INTEGER NOT NULL,
  employee_id INTEGER NOT NULL,
  employee_name TEXT,
  created_at TEXT,
  FOREIGN KEY (flight_id) REFERENCES flights(id),
  FOREIGN KEY (employee_id) REFERENCES employees(id)
);

-- Отгулы и отпуска
CREATE TABLE IF NOT EXISTS leaves (
  id INTEGER PRIMARY KEY,
  employee_id INTEGER NOT NULL,
  employee_name TEXT,
  type TEXT NOT NULL,
  date_from TEXT NOT NULL,
  date_to TEXT NOT NULL,
  comment TEXT,
  created_at TEXT,
  FOREIGN KEY (employee_id) REFERENCES employees(id)
);

-- Дополнительные документы сотрудников
CREATE TABLE IF NOT EXISTS employee_documents (
  id INTEGER PRIMARY KEY,
  employee_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  url TEXT,
  created_at TEXT,
  FOREIGN KEY (employee_id) REFERENCES employees(id)
);

-- Уволенные сотрудники (история для аналитики)
CREATE TABLE IF NOT EXISTS dismissed_employees (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  surname TEXT,
  department TEXT,
  dismissed_at TEXT,
  reason TEXT
);

-- Индексы для быстрого поиска
CREATE INDEX IF NOT EXISTS idx_employees_department ON employees(department);
CREATE INDEX IF NOT EXISTS idx_employees_position ON employees(position);
CREATE INDEX IF NOT EXISTS idx_vacancy_responses_vacancy ON vacancy_responses(vacancy_id);
CREATE INDEX IF NOT EXISTS idx_invitations_flight ON invitations(flight_id);
CREATE INDEX IF NOT EXISTS idx_flight_assignments_flight ON flight_assignments(flight_id);
CREATE INDEX IF NOT EXISTS idx_leaves_employee ON leaves(employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_documents_employee ON employee_documents(employee_id);

-- Журнал ошибок сайта (для администратора) + сообщения от сотрудников
CREATE TABLE IF NOT EXISTS error_logs (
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
);
CREATE INDEX IF NOT EXISTS idx_error_logs_resolved ON error_logs(resolved);
CREATE INDEX IF NOT EXISTS idx_error_logs_created ON error_logs(created_at);
