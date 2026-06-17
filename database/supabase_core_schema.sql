-- Упрощенная схема Supabase: только основные таблицы сайта
-- Проект: https://ddvkzszstatbnoazczji.supabase.co
-- SQL Editor: https://supabase.com/dashboard/project/ddvkzszstatbnoazczji/sql/new
--
-- Таблицы:
-- 1) employees  - сотрудники
-- 2) vacancies  - вакансии
-- 3) flights    - слеты
-- 4) leaves     - отпуск/отгулы
--
-- Важно:
-- Этот файл приводит схему к 4 сущностям:
--   employees, vacancies, flights, leaves
-- Лишние таблицы проекта (если были) будут удалены.

DROP VIEW IF EXISTS public.site_summary;
DROP VIEW IF EXISTS public.core_site_summary;

DROP TABLE IF EXISTS public.error_logs;
DROP TABLE IF EXISTS public.app_stats;
DROP TABLE IF EXISTS public.dismissed_employees;
DROP TABLE IF EXISTS public.employee_documents;
DROP TABLE IF EXISTS public.flight_assignments;
DROP TABLE IF EXISTS public.invitations;
DROP TABLE IF EXISTS public.vacancy_responses;
DROP TABLE IF EXISTS public.ref_departments;
DROP TABLE IF EXISTS public.ref_positions;
DROP TABLE IF EXISTS public.users;

CREATE TABLE IF NOT EXISTS employees (
  id BIGINT PRIMARY KEY,
  name TEXT NOT NULL,
  surname TEXT NOT NULL,
  patronymic TEXT,
  birth_date DATE,
  position TEXT NOT NULL,
  department TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  address TEXT,
  salary INTEGER NOT NULL DEFAULT 0,
  hire_date DATE,
  education TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vacancies (
  id BIGINT PRIMARY KEY,
  title TEXT NOT NULL,
  department TEXT NOT NULL,
  salary_from INTEGER,
  salary_to INTEGER,
  requirements TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS flights (
  id BIGINT PRIMARY KEY,
  title TEXT NOT NULL,
  date DATE,
  place TEXT,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by TEXT
);

CREATE TABLE IF NOT EXISTS leaves (
  id BIGINT PRIMARY KEY,
  employee_id BIGINT NOT NULL,
  employee_name TEXT,
  type TEXT NOT NULL DEFAULT 'отгул',
  date_from DATE,
  date_to DATE,
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_employees_department ON employees (department);
CREATE INDEX IF NOT EXISTS idx_employees_position ON employees (position);
CREATE INDEX IF NOT EXISTS idx_vacancies_department ON vacancies (department);
CREATE INDEX IF NOT EXISTS idx_flights_date ON flights (date);
CREATE INDEX IF NOT EXISTS idx_leaves_employee ON leaves (employee_id);
CREATE INDEX IF NOT EXISTS idx_leaves_type ON leaves (type);

-- Сводка по четырем главным разделам
CREATE OR REPLACE VIEW public.core_site_summary AS
SELECT
  (SELECT COUNT(*)::int FROM public.employees) AS employees_count,
  (SELECT COUNT(*)::int FROM public.vacancies) AS vacancies_count,
  (SELECT COUNT(*)::int FROM public.flights) AS flights_count,
  (SELECT COUNT(*)::int FROM public.leaves) AS leaves_count;

-- RLS для прямой работы сайта с anon key
ALTER TABLE employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE vacancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE flights ENABLE ROW LEVEL SECURITY;
ALTER TABLE leaves ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS core_employees_all ON public.employees;
DROP POLICY IF EXISTS core_vacancies_all ON public.vacancies;
DROP POLICY IF EXISTS core_flights_all ON public.flights;
DROP POLICY IF EXISTS core_leaves_all ON public.leaves;

CREATE POLICY core_employees_all ON public.employees
  FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY core_vacancies_all ON public.vacancies
  FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY core_flights_all ON public.flights
  FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY core_leaves_all ON public.leaves
  FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

GRANT SELECT ON public.core_site_summary TO anon, authenticated;

-- Базовые тестовые данные (можно запускать повторно)
INSERT INTO employees (id, name, surname, patronymic, birth_date, position, department, email, phone, address, salary, hire_date, education, notes)
VALUES
  (900001, 'Иван', 'Смирнов', 'Петрович', '1988-03-15', 'Системный администратор', 'IT', 'i.smirnov@ldpr.ru', '+7 (920) 555-12-34', 'г. Тамбов', 145000, '2019-06-01', 'Высшее', NULL),
  (900002, 'Мария', 'Козлова', 'Андреевна', '1992-11-22', 'Менеджер по персоналу', 'Отдел кадров', 'm.kozlova@ldpr.ru', '+7 (920) 555-23-45', 'г. Тамбов', 95000, '2020-02-10', 'Высшее', NULL),
  (900003, 'Алексей', 'Волков', 'Сергеевич', '1985-07-08', 'Юрист', 'Юридический отдел', 'a.volkov@ldpr.ru', '+7 (920) 555-34-56', NULL, 120000, '2018-09-20', 'Юридическое', NULL)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  surname = EXCLUDED.surname,
  position = EXCLUDED.position,
  department = EXCLUDED.department,
  email = EXCLUDED.email,
  phone = EXCLUDED.phone,
  salary = EXCLUDED.salary,
  updated_at = NOW();

INSERT INTO vacancies (id, title, department, salary_from, salary_to, requirements)
VALUES
  (900101, 'Специалист отдела кадров', 'Отдел кадров', 60000, 90000, 'Опыт от 1 года, знание ТК РФ'),
  (900102, 'Помощник юриста', 'Юридический отдел', 55000, 75000, 'Высшее юридическое или студент очной формы')
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  department = EXCLUDED.department,
  salary_from = EXCLUDED.salary_from,
  salary_to = EXCLUDED.salary_to,
  requirements = EXCLUDED.requirements,
  updated_at = NOW();

INSERT INTO flights (id, title, date, place, description, created_by)
VALUES
  (900201, 'Региональная конференция', '2026-06-15', 'Тамбов, ДК Энергетик', 'Итоги квартала и планы', 'Администратор'),
  (900202, 'Выездная встреча', '2026-07-01', 'Мичуринск', 'Встреча с избирателями', 'Руководство')
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  date = EXCLUDED.date,
  place = EXCLUDED.place,
  description = EXCLUDED.description,
  created_by = EXCLUDED.created_by;

INSERT INTO leaves (id, employee_id, employee_name, type, date_from, date_to, comment)
VALUES
  (900301, 900002, 'Козлова Мария', 'отпуск', '2026-08-01', '2026-08-14', 'Ежегодный'),
  (900302, 900001, 'Смирнов Иван', 'отгул', '2026-05-20', '2026-05-20', 'Личные обстоятельства')
ON CONFLICT (id) DO UPDATE SET
  employee_id = EXCLUDED.employee_id,
  employee_name = EXCLUDED.employee_name,
  type = EXCLUDED.type,
  date_from = EXCLUDED.date_from,
  date_to = EXCLUDED.date_to,
  comment = EXCLUDED.comment;
