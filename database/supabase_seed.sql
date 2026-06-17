-- ═══════════════════════════════════════════════════════════════════════════
-- ВАЖНО: этот файл только ЗАПОЛНЯЕТ таблицы. Сначала ОДИН РАЗ выполните весь файл
--   database/supabase_schema.sql
-- Иначе будет ошибка: relation "ref_positions" does not exist
-- Порядок: 1) supabase_schema.sql → Run   2) supabase_seed.sql → Run
-- ═══════════════════════════════════════════════════════════════════════════
--
-- Тестовые входы: admin@ldpr.ru / admin123 , ivan@ldpr.ru / demo123

DO $guard$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'ref_positions'
  ) THEN
    RAISE EXCEPTION 'Таблицы ещё не созданы. Откройте database/supabase_schema.sql, скопируйте ВЕСЬ текст, выполните Run в SQL Editor, затем снова запустите этот скрипт (supabase_seed.sql).';
  END IF;
END $guard$;

BEGIN;

-- ——— Справочники ———
INSERT INTO ref_positions (name) VALUES
  ('Бухгалтер'),
  ('Глава Молодежной организации'),
  ('Менеджер по персоналу'),
  ('Юрист'),
  ('Системный администратор'),
  ('Заместитель регионального отделения'),
  ('Депутат города Тамбова'),
  ('Заместитель депутата города Тамбова'),
  ('Депутат области Тамбова')
ON CONFLICT (name) DO NOTHING;

INSERT INTO ref_departments (name) VALUES
  ('IT'),
  ('Финансы'),
  ('Правовой'),
  ('Администрация'),
  ('Руководство'),
  ('Юридический отдел'),
  ('Отдел кадров'),
  ('Адвокатский отдел')
ON CONFLICT (name) DO NOTHING;

-- ——— Сотрудники ———
INSERT INTO employees (id, name, surname, patronymic, birth_date, position, department, email, phone, address, salary, hire_date, education, notes, created_at, updated_at) VALUES
  (880001, 'Иван', 'Смирнов', 'Петрович', '1988-03-15', 'Системный администратор', 'IT', 'i.smirnov@ldpr.ru', '+7 (920) 555-12-34', 'г. Тамбов, ул. Советская, 10', 145000, '2019-06-01', 'Высшее техническое', NULL, NOW(), NOW()),
  (880002, 'Мария', 'Козлова', 'Андреевна', '1992-11-22', 'Менеджер по персоналу', 'Отдел кадров', 'm.kozlova@ldpr.ru', '+7 (920) 555-23-45', 'г. Тамбов', 95000, '2020-02-10', 'Высшее', NULL, NOW(), NOW()),
  (880003, 'Алексей', 'Волков', 'Сергеевич', '1985-07-08', 'Юрист', 'Юридический отдел', 'a.volkov@ldpr.ru', '+7 (920) 555-34-56', NULL, 120000, '2018-09-20', 'Юридическое', NULL, NOW(), NOW()),
  (880004, 'Елена', 'Новикова', 'Игоревна', '1990-01-30', 'Бухгалтер', 'Финансы', 'e.novikova@ldpr.ru', '+7 (920) 555-45-67', 'г. Тамбов', 78000, '2021-04-05', 'Экономическое', NULL, NOW(), NOW()),
  (880005, 'Дмитрий', 'Морозов', NULL, '1979-12-01', 'Депутат города Тамбова', 'Руководство', 'd.morozov@ldpr.ru', '+7 (920) 555-56-78', NULL, 180000, '2017-01-15', 'Высшее', 'Заместитель председателя', NOW(), NOW()),
  (880006, 'Ольга', 'Соколова', 'Викторовна', '1995-05-18', 'Глава Молодежной организации', 'Администрация', 'o.sokolova@ldpr.ru', '+7 (920) 555-67-89', NULL, 72000, '2022-08-01', 'Высшее', NULL, NOW(), NOW()),
  (880007, 'Николай', 'Фёдоров', 'Павлович', '1991-09-05', 'Юрист', 'Адвокатский отдел', 'n.fedorov@ldpr.ru', '+7 (920) 555-70-01', 'г. Тамбов', 110000, '2023-03-12', 'Юридическое', NULL, NOW(), NOW()),
  (880008, 'Светлана', 'Орлова', NULL, '1987-04-20', 'Заместитель регионального отделения', 'Правовой', 's.orlova@ldpr.ru', '+7 (920) 555-70-02', NULL, 125000, '2019-11-01', 'Высшее', NULL, NOW(), NOW()),
  (880009, 'Павел', 'Кузнецов', 'Ильич', '1994-02-28', 'Депутат области Тамбова', 'Руководство', 'p.kuznetsov@ldpr.ru', '+7 (920) 555-70-03', NULL, 165000, '2021-01-20', 'Высшее', NULL, NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name, surname = EXCLUDED.surname, patronymic = EXCLUDED.patronymic, birth_date = EXCLUDED.birth_date,
  position = EXCLUDED.position, department = EXCLUDED.department, email = EXCLUDED.email, phone = EXCLUDED.phone,
  address = EXCLUDED.address, salary = EXCLUDED.salary, hire_date = EXCLUDED.hire_date, education = EXCLUDED.education,
  notes = EXCLUDED.notes, updated_at = NOW();

-- ——— Пользователи ———
INSERT INTO users (id, name, email, password, role, employee_id, created_at, last_login) VALUES
  (880101, 'Администратор', 'admin@ldpr.ru', 'admin123', 'admin', NULL, NOW(), NULL),
  (880102, 'Иван Смирнов', 'ivan@ldpr.ru', 'demo123', 'worker', 880001, NOW(), NULL)
ON CONFLICT (email) DO UPDATE SET
  name = EXCLUDED.name,
  password = EXCLUDED.password,
  role = EXCLUDED.role,
  employee_id = EXCLUDED.employee_id;

-- ——— Вакансии и отклики ———
INSERT INTO vacancies (id, title, department, salary_from, salary_to, requirements, created_at, updated_at) VALUES
  (880201, 'Специалист отдела кадров', 'Отдел кадров', 60000, 90000, 'Опыт от 1 года, знание ТК РФ', NOW(), NOW()),
  (880202, 'Помощник юриста', 'Юридический отдел', 55000, 75000, 'Высшее юридическое или студент очной формы', NOW(), NOW()),
  (880203, 'Системный администратор (сеть)', 'IT', 90000, 130000, 'Windows/Linux, опыт от 2 лет', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title, department = EXCLUDED.department, salary_from = EXCLUDED.salary_from, salary_to = EXCLUDED.salary_to,
  requirements = EXCLUDED.requirements, updated_at = NOW();

INSERT INTO vacancy_responses (id, vacancy_id, applicant_name, applicant_email, applicant_phone, cover_message, status, created_at, updated_at) VALUES
  (880301, 880201, 'Петр Сидоров', 'p.sidorov@mail.ru', '+7 900 111-22-33', 'Готов приступить с 1-го числа', 'pending', NOW(), NOW()),
  (880302, 880201, 'Анна Лебедева', 'a.lebedeva@mail.ru', '+7 900 222-33-44', NULL, 'accepted', NOW(), NOW()),
  (880303, 880202, 'Константин Рыбаков', 'k.rybakov@mail.ru', '+7 900 333-44-55', 'Студент 4 курса', 'pending', NOW(), NOW()),
  (880304, 880203, 'Артём Зайцев', 'a.zaytsev@mail.ru', '+7 900 444-55-66', 'Опыт администрирования 3 года', 'rejected', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  vacancy_id = EXCLUDED.vacancy_id, applicant_name = EXCLUDED.applicant_name, applicant_email = EXCLUDED.applicant_email,
  applicant_phone = EXCLUDED.applicant_phone, cover_message = EXCLUDED.cover_message, status = EXCLUDED.status, updated_at = NOW();

-- ——— Слёты ———
INSERT INTO flights (id, title, date, place, description, created_at, created_by) VALUES
  (880401, 'Региональная конференция', '2026-06-15', 'Тамбов, ДК «Энергетик»', 'Повестка: итоги квартала, планы на лето', NOW(), 'Администратор'),
  (880402, 'Выездная встреча с избирателями', '2026-07-01', 'Мичуринск', NULL, NOW(), 'Дмитрий Морозов'),
  (880403, 'Штаб молодёжного крыла', '2026-05-10', 'Тамбов, офис', 'Планирование мероприятий лета', NOW(), 'Ольга Соколова')
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title, date = EXCLUDED.date, place = EXCLUDED.place, description = EXCLUDED.description, created_by = EXCLUDED.created_by;

INSERT INTO invitations (id, flight_id, flight_title, flight_date, place, message, read_flag, created_at) VALUES
  (880501, 880401, 'Региональная конференция', '2026-06-15', 'Тамбов, ДК «Энергетик»', 'Приглашаем на конференцию 15 июня.', 0, NOW()),
  (880502, 880402, 'Выездная встреча с избирателями', '2026-07-01', 'Мичуринск', 'Участие по желанию.', 1, NOW()),
  (880503, 880403, 'Штаб молодёжного крыла', '2026-05-10', 'Тамбов, офис', 'Сбор активистов.', 0, NOW())
ON CONFLICT (id) DO UPDATE SET
  flight_id = EXCLUDED.flight_id, flight_title = EXCLUDED.flight_title, flight_date = EXCLUDED.flight_date,
  place = EXCLUDED.place, message = EXCLUDED.message, read_flag = EXCLUDED.read_flag;

INSERT INTO flight_assignments (id, flight_id, employee_id, employee_name, created_at) VALUES
  (880601, 880401, 880001, 'Смирнов Иван', NOW()),
  (880602, 880401, 880002, 'Козлова Мария', NOW()),
  (880603, 880402, 880005, 'Морозов Дмитрий', NOW()),
  (880604, 880403, 880006, 'Соколова Ольга', NOW()),
  (880605, 880403, 880007, 'Фёдоров Николай', NOW())
ON CONFLICT (id) DO UPDATE SET
  flight_id = EXCLUDED.flight_id, employee_id = EXCLUDED.employee_id, employee_name = EXCLUDED.employee_name;

-- ——— Отпуска / отгулы ———
INSERT INTO leaves (id, employee_id, employee_name, type, date_from, date_to, comment, created_at) VALUES
  (880701, 880004, 'Новикова Елена', 'отпуск', '2026-08-01', '2026-08-14', 'Ежегодный', NOW()),
  (880702, 880001, 'Смирнов Иван', 'отгул', '2026-05-20', '2026-05-20', 'Личные обстоятельства', NOW()),
  (880703, 880003, 'Волков Алексей', 'отпуск', '2026-07-01', '2026-07-14', 'Ежегодный основной', NOW()),
  (880704, 880008, 'Орлова Светлана', 'отгул', '2026-04-02', '2026-04-02', NULL, NOW())
ON CONFLICT (id) DO UPDATE SET
  employee_id = EXCLUDED.employee_id, employee_name = EXCLUDED.employee_name, type = EXCLUDED.type,
  date_from = EXCLUDED.date_from, date_to = EXCLUDED.date_to, comment = EXCLUDED.comment;

-- ——— Документы (без файла — только запись) ———
INSERT INTO employee_documents (id, employee_id, title, description, url, created_at) VALUES
  (880801, 880001, 'Трудовой договор', 'Основной договор', NULL, NOW()),
  (880802, 880003, 'Удостоверение', 'Копия удостоверения адвоката', NULL, NOW())
ON CONFLICT (id) DO UPDATE SET
  employee_id = EXCLUDED.employee_id, title = EXCLUDED.title, description = EXCLUDED.description, url = EXCLUDED.url;

-- ——— Уволенные (история) + счётчик ———
INSERT INTO dismissed_employees (name, surname, department, dismissed_at, reason) VALUES
  ('Сергей', 'Петров', 'Администрация', NOW() - INTERVAL '60 days', 'Переезд в другой регион'),
  ('Татьяна', 'Иванова', 'Финансы', NOW() - INTERVAL '120 days', 'Собственное желание');

INSERT INTO app_stats (key, value) VALUES ('total_dismissed', '2')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- ——— Пример записи в журнале ошибок ———
INSERT INTO error_logs (message, source, stack, url, user_agent, reported_by, resolved, created_at) VALUES
  ('Тестовая запись журнала после заполнения БД', 'seed', NULL, '/', 'seed-script', 'Система', 0, NOW());

COMMIT;

-- Сводная строка для Table Editor / API (повторяет определение из supabase_schema.sql, если схема была старой)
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
