-- Схема PostgreSQL для Supabase (проект CFITH / учёт сотрудников).
-- Проект: https://ddvkzszstatbnoazczji.supabase.co
-- SQL Editor этого проекта: https://supabase.com/dashboard/project/ddvkzszstatbnoazczji/sql/new
-- Вставьте весь файл → Run (один раз).
-- Демо-данные: database/supabase_seed.sql (выполните отдельным запросом после схемы).
-- Типы и поля согласованы с database/schema.sql и server.js (SQLite).

-- Справочники: id назначает БД (в коде вставляется только name)
CREATE TABLE IF NOT EXISTS ref_positions (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS ref_departments (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

-- Явные id из приложения (как в SQLite)
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  employee_id INTEGER,
  created_at TIMESTAMPTZ,
  last_login TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS employees (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  surname TEXT NOT NULL,
  patronymic TEXT,
  birth_date DATE,
  position TEXT NOT NULL,
  department TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT,
  salary INTEGER NOT NULL,
  hire_date DATE,
  education TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS vacancies (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  department TEXT NOT NULL,
  salary_from INTEGER,
  salary_to INTEGER,
  requirements TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS vacancy_responses (
  id INTEGER PRIMARY KEY,
  vacancy_id INTEGER NOT NULL REFERENCES vacancies (id) ON DELETE CASCADE,
  applicant_name TEXT,
  applicant_email TEXT,
  applicant_phone TEXT,
  cover_message TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS flights (
  id INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  date DATE,
  place TEXT,
  description TEXT,
  created_at TIMESTAMPTZ,
  created_by TEXT
);

CREATE TABLE IF NOT EXISTS invitations (
  id INTEGER PRIMARY KEY,
  flight_id INTEGER NOT NULL REFERENCES flights (id) ON DELETE CASCADE,
  flight_title TEXT,
  flight_date TEXT,
  place TEXT,
  message TEXT,
  read_flag SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS flight_assignments (
  id INTEGER PRIMARY KEY,
  flight_id INTEGER NOT NULL REFERENCES flights (id) ON DELETE CASCADE,
  employee_id INTEGER NOT NULL,
  employee_name TEXT,
  created_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS leaves (
  id INTEGER PRIMARY KEY,
  employee_id INTEGER NOT NULL,
  employee_name TEXT,
  type TEXT NOT NULL,
  date_from DATE,
  date_to DATE,
  comment TEXT,
  created_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS employee_documents (
  id INTEGER PRIMARY KEY,
  employee_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  url TEXT,
  created_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS dismissed_employees (
  id SERIAL PRIMARY KEY,
  name TEXT,
  surname TEXT,
  department TEXT,
  dismissed_at TIMESTAMPTZ,
  reason TEXT
);

CREATE TABLE IF NOT EXISTS app_stats (
  key TEXT PRIMARY KEY,
  value TEXT
);

INSERT INTO app_stats (key, value)
VALUES ('total_dismissed', '0')
ON CONFLICT (key) DO NOTHING;

CREATE TABLE IF NOT EXISTS error_logs (
  id SERIAL PRIMARY KEY,
  message TEXT NOT NULL,
  source TEXT,
  stack TEXT,
  url TEXT,
  user_agent TEXT,
  reported_by TEXT,
  resolved SMALLINT NOT NULL DEFAULT 0,
  resolved_at TIMESTAMPTZ,
  resolved_by TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_employees_department ON employees (department);
CREATE INDEX IF NOT EXISTS idx_employees_position ON employees (position);
CREATE INDEX IF NOT EXISTS idx_vacancy_responses_vacancy ON vacancy_responses (vacancy_id);
CREATE INDEX IF NOT EXISTS idx_invitations_flight ON invitations (flight_id);
CREATE INDEX IF NOT EXISTS idx_flight_assignments_flight ON flight_assignments (flight_id);
CREATE INDEX IF NOT EXISTS idx_leaves_employee ON leaves (employee_id);
CREATE INDEX IF NOT EXISTS idx_employee_documents_employee ON employee_documents (employee_id);
CREATE INDEX IF NOT EXISTS idx_error_logs_resolved ON error_logs (resolved);
CREATE INDEX IF NOT EXISTS idx_error_logs_created ON error_logs (created_at);

-- Сводка для SQL Editor / отчётов (данные на сайте считаются из тех же таблиц через API)
CREATE OR REPLACE VIEW public.site_summary AS
SELECT
  (SELECT COUNT(*)::int FROM public.employees) AS employees_count,
  (SELECT COUNT(*)::int FROM public.vacancies) AS vacancies_count,
  (SELECT COUNT(*)::int FROM public.vacancy_responses) AS vacancy_responses_count,
  (SELECT COUNT(*)::int FROM public.flights) AS flights_count,
  (SELECT COUNT(*)::int FROM public.leaves) AS leaves_count,
  (SELECT COUNT(*)::int FROM public.leaves WHERE LOWER(COALESCE(type, '')) LIKE '%отпуск%') AS vacations_count,
  (SELECT COUNT(DISTINCT department)::int FROM public.employees WHERE COALESCE(department, '') <> '') AS departments_count;

GRANT SELECT ON public.site_summary TO anon, authenticated;

-- users.employee_id без FK — как в SQLite (ссылка может быть установлена до появления строки в employees).

-- ——— Доступ с сайта (anon key): RLS + Storage — выполните после создания таблиц ———
-- Внимание: политики ниже открывают все операции для ролей anon/authenticated.
-- Для публичного интерната ограничьте доступ (отдельные политики, Supabase Auth и т.д.).

ALTER TABLE ref_positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ref_departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE vacancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE vacancy_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE flights ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE flight_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE leaves ENABLE ROW LEVEL SECURITY;
ALTER TABLE employee_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE dismissed_employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE error_logs ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'ref_positions', 'ref_departments', 'users', 'employees', 'vacancies', 'vacancy_responses',
    'flights', 'invitations', 'flight_assignments', 'leaves', 'employee_documents',
    'dismissed_employees', 'app_stats', 'error_logs'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS cfith_anon_all ON public.%I', t);
    EXECUTE format(
      'CREATE POLICY cfith_anon_all ON public.%I FOR ALL TO anon, authenticated USING (true) WITH CHECK (true)',
      t
    );
  END LOOP;
END $$;

INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('employee-documents', 'employee-documents', true, 52428800)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public, file_size_limit = EXCLUDED.file_size_limit;

DROP POLICY IF EXISTS cfith_storage_select ON storage.objects;
DROP POLICY IF EXISTS cfith_storage_insert ON storage.objects;
DROP POLICY IF EXISTS cfith_storage_update ON storage.objects;
DROP POLICY IF EXISTS cfith_storage_delete ON storage.objects;

CREATE POLICY cfith_storage_select ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'employee-documents');
CREATE POLICY cfith_storage_insert ON storage.objects FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'employee-documents');
CREATE POLICY cfith_storage_update ON storage.objects FOR UPDATE TO anon, authenticated USING (bucket_id = 'employee-documents');
CREATE POLICY cfith_storage_delete ON storage.objects FOR DELETE TO anon, authenticated USING (bucket_id = 'employee-documents');
