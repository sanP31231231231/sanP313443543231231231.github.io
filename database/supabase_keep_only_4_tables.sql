-- Оставить в БД только 4 таблицы:
-- employees, vacancies, flights, leaves
-- Проект: https://ddvkzszstatbnoazczji.supabase.co
-- Запускать в Supabase SQL Editor одним запросом.

BEGIN;

-- 1) Сносим все таблицы в схеме public, кроме нужных четырех
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
      AND tablename NOT IN ('employees', 'vacancies', 'flights', 'leaves')
  LOOP
    EXECUTE format('DROP TABLE IF EXISTS public.%I CASCADE', r.tablename);
  END LOOP;
END $$;

-- 2) Сносим все view в public, кроме сводки (переопределим ниже)
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT viewname
    FROM pg_views
    WHERE schemaname = 'public'
      AND viewname NOT IN ('core_site_summary')
  LOOP
    EXECUTE format('DROP VIEW IF EXISTS public.%I CASCADE', r.viewname);
  END LOOP;
END $$;

-- 3) Создаем / подтверждаем 4 таблицы
CREATE TABLE IF NOT EXISTS public.employees (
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

CREATE TABLE IF NOT EXISTS public.vacancies (
  id BIGINT PRIMARY KEY,
  title TEXT NOT NULL,
  department TEXT NOT NULL,
  salary_from INTEGER,
  salary_to INTEGER,
  requirements TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.flights (
  id BIGINT PRIMARY KEY,
  title TEXT NOT NULL,
  date DATE,
  place TEXT,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by TEXT
);

CREATE TABLE IF NOT EXISTS public.leaves (
  id BIGINT PRIMARY KEY,
  employee_id BIGINT NOT NULL,
  employee_name TEXT,
  type TEXT NOT NULL DEFAULT 'отгул',
  date_from DATE,
  date_to DATE,
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4) Индексы
CREATE INDEX IF NOT EXISTS idx_employees_department ON public.employees (department);
CREATE INDEX IF NOT EXISTS idx_employees_position ON public.employees (position);
CREATE INDEX IF NOT EXISTS idx_vacancies_department ON public.vacancies (department);
CREATE INDEX IF NOT EXISTS idx_flights_date ON public.flights (date);
CREATE INDEX IF NOT EXISTS idx_leaves_employee ON public.leaves (employee_id);

-- 5) Сводка только по 4 таблицам
DROP VIEW IF EXISTS public.core_site_summary CASCADE;
CREATE VIEW public.core_site_summary AS
SELECT
  (SELECT COUNT(*)::int FROM public.employees) AS employees_count,
  (SELECT COUNT(*)::int FROM public.vacancies) AS vacancies_count,
  (SELECT COUNT(*)::int FROM public.flights) AS flights_count,
  (SELECT COUNT(*)::int FROM public.leaves) AS leaves_count;

-- 6) RLS
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vacancies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leaves ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS core_employees_all ON public.employees;
DROP POLICY IF EXISTS core_vacancies_all ON public.vacancies;
DROP POLICY IF EXISTS core_flights_all ON public.flights;
DROP POLICY IF EXISTS core_leaves_all ON public.leaves;

CREATE POLICY core_employees_all ON public.employees
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY core_vacancies_all ON public.vacancies
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY core_flights_all ON public.flights
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY core_leaves_all ON public.leaves
  FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

GRANT SELECT ON public.core_site_summary TO anon, authenticated;

COMMIT;
