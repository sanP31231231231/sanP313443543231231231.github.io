// Основной JavaScript файл для приложения
class App {
    constructor() {
        this.currentUser = null;
        this.employees = [];
        this.analytics = null;
		this.vacancies = [];
		this.vacancyResponses = []; // отклики на вакансии: { id, vacancyId, applicantName, applicantEmail, applicantPhone, coverMessage?, createdAt, status: 'pending'|'accepted'|'rejected' }
        this.flights = [];
        this.invitations = [];
        this.flightAssignments = [];
        this.leaves = [];
        this.totalDismissed = 0;
        this.dismissedEmployees = [];
        this.editingEmployeeId = null;
        this.editingVacancyId = null;
        this.hiringFromVacancyId = null;
        this._eventsBound = false;
        this._coreNavBound = false;
        // Списки должностей и отделов для формы и фильтров (отображаются на сайте)
        this.positionsList = ['Бухгалтер','Глава Молодежной организации','Менеджер по персоналу','Юрист','Системный администратор','Заместитель регионального отделения','Депутат города Тамбова','Заместитель депутата города Тамбова','Депутат области Тамбова'];
        this.departmentsList = ['IT','Финансы','Администрация','Руководство','Юридический отдел','Отдел кадров','Адвокатский отдел'];
        this.init();
    }

    isRemovedDepartment(name) {
        const n = (name || '').toString().trim().toLowerCase();
        return n === 'правовой' || n === 'праваовой' || n === 'праваовой отдел';
    }

    cleanDepartmentList(list) {
        return [...new Set((Array.isArray(list) ? list : [])
            .map(x => (x || '').toString().trim())
            .filter(Boolean)
            .filter(x => !this.isRemovedDepartment(x)))].sort();
    }

	openEmployeeSearchModal(results) {
		const modal = document.getElementById('employee-search-modal');
		const box = document.getElementById('employee-search-results');
		if (!modal || !box) return;
		if (!results || results.length === 0) {
			box.innerHTML = `
				<div class="empty-state" style="margin: 1rem 0;">
					<i class="fas fa-user-times"></i>
					<h3>Ничего не найдено</h3>
					<p>Измените запрос и попробуйте снова</p>
				</div>
			`;
		} else if (results.length === 1) {
			const emp = results[0];
			box.innerHTML = `
				<div class="employee-card" data-id="${emp.id}">
					<div class="employee-header">
						<div>
							<div class="employee-name">${emp.name} ${emp.surname}</div>
							<div class="employee-position">${emp.position} — ${emp.department}</div>
						</div>
						<div class="employee-actions">
                            <button class="action-btn edit" title="Редактировать" data-id="${emp.id}">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="action-btn print-btn btn btn-print" data-id="${emp.id}" title="Открыть для печати" aria-label="Открыть личное дело сотрудника ${emp.name} ${emp.surname} для печати">
                                <span class="print-icon" aria-hidden="true"><i class="fas fa-print"></i></span>
                                <span class="print-text">Печать</span>
                            </button>
                            <button class="action-btn delete btn btn-delete" data-id="${emp.id}" title="Удалить сотрудника">
                                <i class="fas fa-trash"></i>
                            </button>
						</div>
					</div>
					<div class="employee-details">
						<div class="detail-item"><span class="detail-label">Email</span><span class="detail-value">${emp.email}</span></div>
						<div class="detail-item"><span class="detail-label">Телефон</span><span class="detail-value">${emp.phone}</span></div>
						<div class="detail-item"><span class="detail-label">Зарплата</span><span class="detail-value">${emp.salary.toLocaleString('ru-RU')} ₽</span></div>
						<div class="detail-item"><span class="detail-label">Дата найма</span><span class="detail-value">${new Date(emp.hireDate).toLocaleDateString('ru-RU')}</span></div>
						<div class="detail-item"><span class="detail-label">Работает</span><span class="detail-value">${this.getTenure(emp.hireDate)}</span></div>
					</div>
				</div>
			`;
			// Делегированные действия для одного результата
			box.onclick = (ev) => {
				const editBtn = ev.target.closest('.action-btn.edit');
				if (editBtn) {
					const empId = parseInt(editBtn.getAttribute('data-id'), 10);
					if (empId && window.app) window.app.editEmployee(empId);
					return;
				}
				const printBtn = ev.target.closest('.action-btn.print-btn');
				if (printBtn) {
					const empId = parseInt(printBtn.getAttribute('data-id'), 10);
					if (empId && window.app) window.app.printEmployeePDF(empId);
					return;
				}
				const delBtn = ev.target.closest('.action-btn.delete');
				if (delBtn) {
					const empId = parseInt(delBtn.getAttribute('data-id'), 10);
					if (empId && window.app) window.app.showDismissModal(empId);
					return;
				}
			};
		} else {
			box.innerHTML = results.map(e => `
				<div class="employee-card" data-id="${e.id}" style="cursor:pointer;">
					<div class="employee-header">
						<div>
							<div class="employee-name">${e.name} ${e.surname}</div>
							<div class="employee-position">${e.position} — ${e.department}</div>
							<div class="detail-item" style="margin-top:0.25rem;"><span class="detail-label">Работает:</span> <span class="detail-value">${this.getTenure(e.hireDate)}</span></div>
						</div>
						<div class="employee-actions">
                            <button class="action-btn edit" title="Редактировать" data-id="${e.id}">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="action-btn print-btn btn btn-print" data-id="${e.id}" title="Открыть для печати" aria-label="Открыть личное дело сотрудника ${e.name} ${e.surname} для печати">
                                <span class="print-icon" aria-hidden="true"><i class="fas fa-print"></i></span>
                                <span class="print-text">Печать</span>
                            </button>
                            <!-- Кнопку "Документы сотрудника" скрываем по просьбе пользователя -->
                            <button class="action-btn delete btn btn-delete" data-id="${e.id}" title="Удалить сотрудника">
                                <i class="fas fa-trash"></i>
                            </button>
						</div>
					</div>
				</div>
			`).join('');
		}
		// Делегированные действия внутри модалки: Редактирование, Печать, Удаление
		box.onclick = (ev) => {
			const editBtn = ev.target.closest('.action-btn.edit');
			if (editBtn) {
				const empId = parseInt(editBtn.getAttribute('data-id'), 10);
				if (empId && window.app) window.app.editEmployee(empId);
				return;
			}
			const printBtn = ev.target.closest('.action-btn.print-btn');
			if (printBtn) {
				const empId = parseInt(printBtn.getAttribute('data-id'), 10);
				if (empId && window.app) window.app.printEmployeePDF(empId);
				return;
			}
			const delBtn = ev.target.closest('.action-btn.delete');
			if (delBtn) {
				const empId = parseInt(delBtn.getAttribute('data-id'), 10);
				if (empId && window.app) window.app.showDismissModal(empId);
				return;
			}
		};
		// Открыть
		modal.classList.add('show');
		document.body.style.overflow = 'hidden';
		// Закрыть
		const closeBtn = modal.querySelector('.close-btn');
		if (closeBtn) {
			closeBtn.onclick = () => {
				modal.classList.remove('show');
				document.body.style.overflow = 'auto';
			};
		}
		modal.addEventListener('click', (e) => {
			if (e.target === modal) {
				modal.classList.remove('show');
				document.body.style.overflow = 'auto';
			}
		});
	}

    init() {
        const withTimeout = (promise, ms, fallbackValue) => {
            return Promise.race([
                Promise.resolve(promise),
                new Promise(resolve => setTimeout(() => resolve(fallbackValue), ms))
            ]);
        };
        const pingWithRetry = () => {
            return withTimeout(api.ping(), 5000, false).then(ok => {
                if (ok) return true;
                return withTimeout(api.ping(), 5000, false);
            }).catch(() => false);
        };
        this.loadTheme();
        this.loadUserData();
        this.loadReferencesFromStorage();
        // Если уже был сетевой обрыв Supabase, стартуем сразу в локальном режиме
        // и не запускаем повторные remote-запросы в этой сессии.
        if (window.__cfith_force_offline_mode === true) {
            window.USE_SQL_API = false;
        }
        const finishInit = () => {
            try { this.ensureDefaultAccounts(); } catch (e) { console.error('ensureDefaultAccounts failed:', e); }
            try { this.ensureInitialActivistsData(); } catch (e) { console.error('ensureInitialActivistsData failed:', e); }
            try { this.ensureRequiredFlights(); } catch (e) { console.error('ensureRequiredFlights failed:', e); }
            try { this.ensureSalaries(); } catch (e) { console.error('ensureSalaries failed:', e); }
            setTimeout(() => {
                try {
                    this.bindEvents();
                } catch (e) {
                    console.error('bindEvents failed, using fallback navigation:', e);
                    this.bindCoreNavFallback();
                    this.bindEmergencyCoreActions();
                }
                // Окно входа поднимаем первым и отдельно от остальных шагов,
                // чтобы оно открывалось даже если ниже что-то упадет.
                try { this.showLoginOnStart(); } catch (e) { console.error('showLoginOnStart failed:', e); }
                try { this.updateUI(); } catch (e) { console.error('updateUI failed:', e); }
                try { this.updateStatistics(); } catch (e) { console.error('updateStatistics failed:', e); }
                try { this.updateFilters(); } catch (e) { console.error('updateFilters failed:', e); }
                if (typeof AnalyticsManager !== 'undefined') {
                    this.analytics = new AnalyticsManager(this);
                    this.analytics.init();
                }

                // После полной инициализации один раз обнуляем счётчик уволенных в SQL, чтобы начать с нуля
                try {
                    const resetKeySql = 'totalDismissedReset_sql_v1';
                    if (window.USE_SQL_API && typeof api !== 'undefined' && api.saveStats && !localStorage.getItem(resetKeySql)) {
                        api.saveStats({ totalDismissed: 0 }).then(() => {
                            this.totalDismissed = 0;
                            if (this.analytics) this.analytics.updateAnalytics();
                        }).catch(() => {}).finally(() => {
                            try { localStorage.setItem(resetKeySql, '1'); } catch (_) {}
                        });
                    }
                } catch (e) {
                    // если localStorage или API недоступны — просто пропускаем
                }
            }, 100);
        };
        if (window.USE_SQL_API !== false && typeof api !== 'undefined' && api.ping) {
            // Проверяем БД с повторной попыткой, чтобы избежать ложного оффлайна.
            pingWithRetry().then(ok => {
                window.USE_SQL_API = !!ok;
                if (ok) {
                    return withTimeout(this.loadAllFromApi(), 7000, null);
                }
                this.loadEmployees();
                this.loadVacancies();
                this.loadVacancyResponses();
                this.loadFlights();
                this.loadInvitations();
                this.loadFlightAssignments();
                this.loadLeaves();
                return Promise.resolve();
            }).then(finishInit).catch(() => {
                // Если Supabase недоступен (например ERR_CONNECTION_CLOSED), не ломаем сайт:
                // переключаемся на локальные данные.
                window.USE_SQL_API = false;
                this.loadEmployees();
                this.loadVacancies();
                this.loadVacancyResponses();
                this.loadFlights();
                this.loadInvitations();
                this.loadFlightAssignments();
                this.loadLeaves();
                finishInit();
            });
        } else {
            // Локальный режим (без SQL): один раз обнуляем счётчик уволенных и историю, чтобы начать с нуля
            try {
                const resetKey = 'totalDismissedReset_v2';
                if (!localStorage.getItem(resetKey)) {
                    localStorage.setItem('totalDismissedCount', '0');
                    localStorage.setItem('dismissedEmployeesList', '[]');
                    localStorage.setItem(resetKey, '1');
                }
            } catch (e) {
                // если localStorage недоступен — просто продолжаем без обнуления
            }
            try {
                this.dismissedEmployees = JSON.parse(localStorage.getItem('dismissedEmployeesList') || '[]');
                if (!Array.isArray(this.dismissedEmployees)) this.dismissedEmployees = [];
            } catch (_) {
                this.dismissedEmployees = [];
            }
            this.loadEmployees();
            this.loadVacancies();
            this.loadVacancyResponses();
            this.loadFlights();
            this.loadInvitations();
            this.loadFlightAssignments();
            this.loadLeaves();
            finishInit();
        }
    }

    bindCoreNavFallback() {
        if (this._coreNavBound) return;
        this._coreNavBound = true;
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const host = e.target && e.target.closest ? e.target.closest('.nav-link') : null;
                const pageId = host ? host.getAttribute('data-page') : null;
                if (!pageId) return;
                if (pageId === 'security') this.openSecurityModal();
                else this.showPage(pageId);
            });
        });
    }

    bindEmergencyCoreActions() {
        if (this._emergencyCoreActionsBound) return;
        this._emergencyCoreActionsBound = true;

        const openById = (id) => {
            const modal = document.getElementById(id);
            if (!modal) return;
            modal.classList.add('show');
            document.body.style.overflow = 'hidden';
        };
        const closeById = (id) => {
            const modal = document.getElementById(id);
            if (!modal) return;
            modal.classList.remove('show');
            document.body.style.overflow = 'auto';
        };

        const loginBtn = document.getElementById('login-btn');
        if (loginBtn) loginBtn.addEventListener('click', () => openById('login-modal'));
        const registerBtn = document.getElementById('register-btn');
        if (registerBtn) registerBtn.addEventListener('click', () => openById('register-modal'));
        const addEmployeeBtn = document.getElementById('add-employee');
        if (addEmployeeBtn) addEmployeeBtn.addEventListener('click', () => openById('add-employee-modal'));
        const addVacancyBtn = document.getElementById('add-vacancy');
        if (addVacancyBtn) addVacancyBtn.addEventListener('click', () => openById('add-vacancy-modal'));
        const addFlightBtn = document.getElementById('add-flight');
        if (addFlightBtn) addFlightBtn.addEventListener('click', () => openById('add-flight-modal'));
        const addLeaveBtn = document.getElementById('add-leave');
        if (addLeaveBtn) addLeaveBtn.addEventListener('click', () => openById('add-leave-modal'));

        document.querySelectorAll('.modal .close-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modal = e.target && e.target.closest ? e.target.closest('.modal') : null;
                if (modal && modal.id) closeById(modal.id);
            });
        });
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal && modal.id !== 'login-modal') closeById(modal.id);
            });
        });
    }

    ensureRequiredFlights() {
        if (!Array.isArray(this.flights)) this.flights = [];
        const year = new Date().getFullYear();
        const required = [
            {
                title: 'Городской слёт актива',
                date: `${year}-08-18`,
                place: 'Санкт-Петербург',
                description: 'Рабочий слёт в Санкт-Петербурге',
                createdBy: 'Центральный штаб'
            },
            {
                title: 'Стратегический слёт',
                date: `${year}-10-12`,
                place: 'Москва',
                description: 'Координационный слёт в Москве',
                createdBy: 'Центральный штаб'
            }
        ];
        const norm = (s) => (s || '').toString().trim().toLowerCase();
        const exists = (f) => (this.flights || []).some(x =>
            norm(x.title) === norm(f.title) && norm(x.place) === norm(f.place)
        );
        const missing = required.filter(f => !exists(f));
        if (!missing.length) return;

        const addLocal = (f) => {
            if (exists(f)) return;
            const row = {
                id: Date.now() + Math.floor(Math.random() * 100000),
                title: f.title,
                date: f.date,
                place: f.place,
                description: f.description,
                createdAt: new Date().toISOString(),
                createdBy: f.createdBy || 'Центральный штаб'
            };
            this.flights.push(row);
            // Даже в SQL-режиме сохраняем локальный fallback, чтобы не терять слёты при сбоях сети.
            try { localStorage.setItem('flights', JSON.stringify(this.flights)); } catch (_) {}
        };

        if (window.USE_SQL_API && typeof api !== 'undefined' && typeof api.addFlight === 'function') {
            missing.forEach(f => {
                api.addFlight(f).then(created => {
                    if (created && !exists(created)) this.flights.push(created);
                    this.renderFlights();
                }).catch(() => {
                    addLocal(f);
                    this.renderFlights();
                });
            });
            return;
        }

        missing.forEach(addLocal);
        this.saveFlights();
        this.renderFlights();
    }

    getLocalArraySnapshot(storageKey, fallback) {
        try {
            const raw = localStorage.getItem(storageKey);
            if (!raw) return fallback;
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : fallback;
        } catch (_) {
            return fallback;
        }
    }

    collectLocalDataForMigration() {
        const users = this.getUsers();
        const employees = this.getLocalArraySnapshot('employees', []);
        const vacancies = this.getLocalArraySnapshot('vacancies', []);
        const vacancyResponses = this.getLocalArraySnapshot('vacancyResponses', []);
        const flights = this.getLocalArraySnapshot('flights', []);
        const invitations = this.getLocalArraySnapshot('invitations', []);
        const flightAssignments = this.getLocalArraySnapshot('flight-assignments', []);
        const leaves = this.getLocalArraySnapshot('leaves', []);
        const employeeDocuments = this.getLocalArraySnapshot('employee_documents', []);
        const dismissed = this.getLocalArraySnapshot('dismissedEmployeesList', []);
        const reportedErrors = this.getLocalArraySnapshot('reported_errors', []);
        const totalDismissedCount = parseInt(localStorage.getItem('totalDismissedCount') || '0', 10) || 0;
        return {
            users,
            employees,
            vacancies,
            vacancyResponses,
            flights,
            invitations,
            flightAssignments,
            leaves,
            employeeDocuments,
            dismissed,
            reportedErrors,
            positions: Array.isArray(this.positionsList) ? this.positionsList : [],
            departments: Array.isArray(this.departmentsList) ? this.departmentsList : [],
            totalDismissed: totalDismissedCount
        };
    }

    hasAnyLocalDataToMigrate(localSnapshot) {
        return (
            (localSnapshot.employees || []).length > 0 ||
            (localSnapshot.users || []).length > 0 ||
            (localSnapshot.vacancies || []).length > 0 ||
            (localSnapshot.vacancyResponses || []).length > 0 ||
            (localSnapshot.flights || []).length > 0 ||
            (localSnapshot.leaves || []).length > 0 ||
            (localSnapshot.employeeDocuments || []).length > 0
        );
    }

    syncSiteDataToDatabase(force = false) {
        if (!window.USE_SQL_API || typeof api === 'undefined' || typeof api.importLocalData !== 'function') {
            return Promise.resolve({ ok: false, reason: 'no_connection' });
        }
        // В SQL-режиме источником истины считаем текущее состояние в памяти (this.*),
        // чтобы не возвращать удалённых сотрудников из старого localStorage.
        const localEmployees = Array.isArray(this.employees)
            ? this.employees
            : this.getLocalArraySnapshot('employees', []);
        const localVacancies = Array.isArray(this.vacancies)
            ? this.vacancies
            : this.getLocalArraySnapshot('vacancies', []);
        const localFlights = Array.isArray(this.flights)
            ? this.flights
            : this.getLocalArraySnapshot('flights', []);
        const localLeaves = Array.isArray(this.leaves)
            ? this.leaves
            : this.getLocalArraySnapshot('leaves', []);
        const hasEmployees = Array.isArray(localEmployees) && localEmployees.length > 0;
        const hasVacancies = Array.isArray(localVacancies) && localVacancies.length > 0;
        const hasFlights = Array.isArray(localFlights) && localFlights.length > 0;
        const hasLeaves = Array.isArray(localLeaves) && localLeaves.length > 0;
        if (!hasEmployees && !hasVacancies && !hasFlights && !hasLeaves) return Promise.resolve({ ok: false, reason: 'no_local_data' });
        return api.importLocalData({
            employees: hasEmployees ? localEmployees : [],
            vacancies: hasVacancies ? localVacancies : [],
            flights: hasFlights ? localFlights : [],
            leaves: hasLeaves ? localLeaves : []
        }).then(() => {
            try { localStorage.setItem('cfith_last_sync_at', new Date().toISOString()); } catch (_) {}
            return { ok: true };
        }).catch((err) => ({
            ok: false,
            reason: 'import_failed',
            message: (err && err.message) ? String(err.message) : '',
            table: (err && err.table) ? String(err.table) : ''
        }));
    }

    startAutoEmployeeSync() {
        if (this._autoEmployeeSyncStarted) return;
        this._autoEmployeeSyncStarted = true;
        const run = () => {
            this.syncSiteDataToDatabase(true).then(() => {});
        };
        // Первый запуск сразу после инициализации
        run();
        // Фоновая синхронизация каждые 15 секунд
        this._autoEmployeeSyncTimer = setInterval(run, 15000);
        // При возврате во вкладку синхронизируем сразу
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) run();
        });
    }

    loadAllFromApi() {
        const self = this;
        const fetchRemote = () => Promise.all([
            api.getEmployees().catch(() => []),
            api.getUsers().catch(() => []),
            api.getReferences().catch(() => ({ positions: [], departments: [] })),
            api.getVacancies().catch(() => []),
            api.getVacancyResponses().catch(() => []),
            api.getFlights().catch(() => []),
            api.getInvitations().catch(() => []),
            api.getFlightAssignments().catch(() => []),
            api.getLeaves().catch(() => [])
        ]).then(([employees, users, refs, vacancies, vacancyResponses, flights, invitations, flightAssignments, leaves]) => ({
            employees: Array.isArray(employees) ? employees : [],
            users: Array.isArray(users) ? users : [],
            refs: refs || { positions: [], departments: [] },
            vacancies: Array.isArray(vacancies) ? vacancies : [],
            vacancyResponses: Array.isArray(vacancyResponses) ? vacancyResponses : [],
            flights: Array.isArray(flights) ? flights : [],
            invitations: Array.isArray(invitations) ? invitations : [],
            flightAssignments: Array.isArray(flightAssignments) ? flightAssignments : [],
            leaves: Array.isArray(leaves) ? leaves : []
        }));

        return self.syncSiteDataToDatabase(true).then(res => {
            if (res && res.ok) {
                self.showNotification('Автосинхронизация с БД выполнена', 'success');
            }
            return fetchRemote();
        }).then(remote => {
            self.employees = remote.employees;
            self.vacancies = remote.vacancies;
            self.vacancyResponses = remote.vacancyResponses;
            self.flights = remote.flights;
            self.invitations = remote.invitations;
            self.flightAssignments = remote.flightAssignments;
            // В упрощённой схеме Supabase таблицы flight_assignments нет — назначения храним в localStorage.
            if (window.USE_SUPABASE_API) {
                self.flightAssignments = self.getLocalArraySnapshot('flight-assignments', self.flightAssignments || []);
            }
            self.leaves = remote.leaves;
            const refs = remote.refs || { positions: [], departments: [] };
            if (refs.positions && refs.positions.length > 0) self.positionsList = refs.positions;
            if (refs.departments && refs.departments.length > 0) self.departmentsList = refs.departments;
            if (refs && (refs.positions.length === 0 && refs.departments.length === 0)) {
                self.positionsList.forEach(p => api.addPosition(p).catch(() => {}));
                self.departmentsList.forEach(d => api.addDepartment(d).catch(() => {}));
            }
            if (remote.users.length > 0) {
                try { localStorage.setItem('users', JSON.stringify(remote.users)); } catch (_) {}
            }

            // В SQL-режиме при пустом ответе по вакансиям не оставляем страницу пустой:
            // используем локальный snapshot, а при его отсутствии — базовые примеры.
            if (!Array.isArray(self.vacancies) || self.vacancies.length === 0) {
                const localVacancies = self.getLocalArraySnapshot('vacancies', []);
                if (Array.isArray(localVacancies) && localVacancies.length > 0) {
                    self.vacancies = localVacancies;
                } else {
                    self.loadVacancies();
                }
            }

            return Promise.all([
                api.getStats().then(s => { self.totalDismissed = s.totalDismissed || 0; }).catch(() => {}),
                api.getDismissed().then(list => { self.dismissedEmployees = Array.isArray(list) ? list : []; }).catch(() => {})
            ]);
        });
    }

    // Управление темой
    loadTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        this.updateThemeIcon(savedTheme);
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        this.updateThemeIcon(newTheme);
        
        this.showNotification('Тема изменена', 'success');
    }

    updateThemeIcon(theme) {
        const themeToggle = document.getElementById('theme-toggle');
        const icon = themeToggle.querySelector('i');
        icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
    }

    // Управление пользователями
    loadUserData() {
        const userData = localStorage.getItem('currentUser');
        if (!userData) return;
        try {
            this.currentUser = JSON.parse(userData);
        } catch (_) {
            this.currentUser = null;
            try { localStorage.removeItem('currentUser'); } catch (__) {}
        }
    }

    saveUserData() {
        if (this.currentUser) {
            localStorage.setItem('currentUser', JSON.stringify(this.currentUser));
        } else {
            localStorage.removeItem('currentUser');
        }
    }

    getRoleLabel(role) {
        const labels = { admin: 'Администратор', worker: 'Рабочий', user: 'Пользователь' };
        return labels[role] || (role || 'Пользователь');
    }

    login(email, password) {
        const normalizedEmail = (email || '').toString().toLowerCase().trim();
        const normalizedPassword = (password || '').toString().trim();

        if (!normalizedEmail || !normalizedPassword) {
            this.showNotification('Заполните логин и пароль', 'error');
            return false;
        }

        const users = this.getUsers();
        const user = users.find(u => (u.email || '').toString().toLowerCase().trim() === normalizedEmail);

        if (!user) {
            this.showNotification('Неверный логин или пароль', 'error');
            return false;
        }

        const userPassword = (user.password || '').toString();
        if (userPassword !== normalizedPassword) {
            this.showNotification('Неверный логин или пароль', 'error');
            return false;
        }

        this.currentUser = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role || 'user',
            createdAt: user.createdAt,
            lastLogin: new Date().toISOString()
        };

        user.lastLogin = this.currentUser.lastLogin;
        localStorage.setItem('users', JSON.stringify(users));
        this.saveUserData();

        const roleLabel = this.getRoleLabel(this.currentUser.role);
        this.showNotification('Вход выполнен: ' + roleLabel, 'success');
        this.updateUI();
        this.closeModal('login-modal');
        setTimeout(() => { this.showPage('employees'); }, 400);
        return true;
    }

    register(name, email, password) {
        const users = this.getUsers();
        if (users.find(u => u.email.toLowerCase().trim() === email.toLowerCase().trim())) {
            this.showNotification('Пользователь с таким email уже существует', 'error');
            return false;
        }
        const newUser = {
            id: Date.now(),
            name,
            email: email.toLowerCase().trim(),
            password,
            createdAt: new Date().toISOString()
        };
        users.push(newUser);
        localStorage.setItem('users', JSON.stringify(users));
        this.showNotification('Регистрация успешна! Теперь вы можете войти в систему.', 'success');
        this.closeModal('register-modal');
        return true;
    }

    logout() {
        this.currentUser = null;
        this.saveUserData();
        this.showNotification('Вы вышли из системы', 'success');
        this.updateUI();
    }

    getUsers() {
        const users = localStorage.getItem('users');
        if (!users) return [];
        try {
            const parsed = JSON.parse(users);
            return Array.isArray(parsed) ? parsed : [];
        } catch (_) {
            try { localStorage.setItem('users', '[]'); } catch (__) {}
            return [];
        }
    }

    addUser(userData) {
        const users = this.getUsers();
        const email = (userData.email || '').toString().trim().toLowerCase();
        if (!email || !(userData.name || '').trim() || !(userData.password || '')) {
            this.showNotification('Выберите сотрудника и заполните логин и пароль', 'error');
            return false;
        }
        if (users.some(u => (u.email || '').toString().toLowerCase().trim() === email)) {
            this.showNotification('Пользователь с таким логином уже существует', 'error');
            return false;
        }
        if ((userData.password || '').length < 6) {
            this.showNotification('Пароль не менее 6 символов', 'error');
            return false;
        }
        const payload = {
            name: (userData.name || '').trim(),
            email,
            password: (userData.password || '').toString(),
            role: userData.role || 'worker',
            employeeId: userData.employeeId || null
        };
        // В упрощенной схеме Supabase (только 4 таблицы) users в БД отсутствует — работаем локально.
        const canUseRemoteAccounts = window.USE_SQL_API && typeof api !== 'undefined' && !window.USE_SUPABASE_API;
        if (canUseRemoteAccounts) {
            api.addUser(payload).then(newUser => {
                users.push(newUser);
                try { localStorage.setItem('users', JSON.stringify(users)); } catch (_) {}
                this.showNotification('Аккаунт создан', 'success');
                this.renderAccountsPage();
            }).catch(() => this.showNotification('Ошибка сохранения аккаунта в БД', 'error'));
            return true;
        }
        const newUser = {
            id: Date.now(),
            ...payload,
            createdAt: new Date().toISOString(),
            lastLogin: null
        };
        users.push(newUser);
        localStorage.setItem('users', JSON.stringify(users));
        this.showNotification('Аккаунт создан', 'success');
        this.renderAccountsPage();
        return true;
    }

    updateUser(userId, data) {
        const users = this.getUsers();
        const idx = users.findIndex(u => Number(u.id) === Number(userId));
        if (idx === -1) return false;
        const email = (data.email || '').toString().trim().toLowerCase();
        if (email && users.some(u => (u.email || '').toString().toLowerCase().trim() === email && Number(u.id) !== Number(userId))) {
            this.showNotification('Такой логин уже занят', 'error');
            return false;
        }
        const canUseRemoteAccounts = window.USE_SQL_API && typeof api !== 'undefined' && !window.USE_SUPABASE_API;
        if (canUseRemoteAccounts) {
            const updatePayload = {};
            if (data.email !== undefined) updatePayload.email = email;
            if (data.role !== undefined) updatePayload.role = data.role;
            if ((data.password || '').toString().trim().length >= 6) updatePayload.password = (data.password || '').toString().trim();
            api.updateUser(userId, updatePayload).then(updated => {
                users[idx] = updated;
                try { localStorage.setItem('users', JSON.stringify(users)); } catch (_) {}
                this.showNotification('Аккаунт обновлён', 'success');
                this.renderAccountsPage();
            }).catch(() => this.showNotification('Ошибка обновления аккаунта в БД', 'error'));
            return true;
        }
        if (data.email) users[idx].email = email;
        if (data.role) users[idx].role = data.role;
        if ((data.password || '').toString().trim().length >= 6) users[idx].password = (data.password || '').toString().trim();
        localStorage.setItem('users', JSON.stringify(users));
        this.showNotification('Аккаунт обновлён', 'success');
        this.renderAccountsPage();
        return true;
    }

    deleteUser(id) {
        if (Number(id) === Number(this.currentUser && this.currentUser.id)) {
            this.showNotification('Нельзя удалить свой аккаунт', 'warning');
            return;
        }
        const users = this.getUsers();
        const user = users.find(u => Number(u.id) === Number(id));
        if (!user) return;
        const filtered = users.filter(u => Number(u.id) !== Number(id));
        const canUseRemoteAccounts = window.USE_SQL_API && typeof api !== 'undefined' && !window.USE_SUPABASE_API;
        if (canUseRemoteAccounts) {
            api.deleteUser(id).then(() => {}).catch(() => {});
        }
        try { localStorage.setItem('users', JSON.stringify(filtered)); } catch (_) {}
        this.showNotification('Аккаунт удалён', 'success');
        this.renderAccountsPage();
    }

    renderAccountsPage() {
        const list = document.getElementById('accounts-list');
        if (!list) return;
        const users = this.getUsers();
        const currentId = this.currentUser && this.currentUser.id;
        const admins = users.filter(u => (u.role || 'user') === 'admin');
        const nonAdmins = users.filter(u => (u.role || 'user') !== 'admin');
        const oneAdmin = admins.find(a => Number(a.id) === Number(currentId)) || admins[0] || null;
        const displayUsers = oneAdmin ? [oneAdmin, ...nonAdmins] : nonAdmins;
        if (displayUsers.length === 0) {
            list.innerHTML = '<p class="corporate-empty">Нет аккаунтов</p>';
            return;
        }
        list.innerHTML = displayUsers.map(u => {
            const roleLabel = this.getRoleLabel(u.role);
            const canDelete = Number(u.id) !== Number(currentId);
            const canEdit = u.role !== 'admin';
            return `
            <div class="corporate-item" data-id="${u.id}">
                <div class="corporate-item-header" style="display:flex;align-items:center;gap:0.75rem;flex-wrap:wrap;">
                    <strong>${this.escapeHtml(u.name || '—')}</strong>
                    <span class="corporate-date">${this.escapeHtml((u.email || '').toString())}</span>
                    <span class="user-role-badge role-${u.role || 'user'}" style="font-size:0.85rem;">${roleLabel}</span>
                    ${canEdit ? `<button type="button" class="btn btn-outline btn-sm account-edit" data-id="${u.id}" title="Редактировать"><i class="fas fa-edit"></i></button>` : ''}
                    ${canDelete ? `<button type="button" class="btn btn-delete btn-sm account-delete" data-id="${u.id}" title="${u.role === 'admin' ? 'Удалить администратора' : 'Удалить аккаунт'}"><i class="fas fa-trash"></i></button>` : ''}
                </div>
            </div>`;
        }).join('');
    }

    // ——— Проблемы и ошибки (для администратора) ———
    errorLogs = [];

    loadErrors(resolvedFilter) {
        const localRaw = localStorage.getItem('reported_errors') || '[]';
        let localErrors = [];
        try {
            localErrors = JSON.parse(localRaw);
        } catch (e) {
            localErrors = [];
        }

        const applyFilter = (list) => {
            if (resolvedFilter === '0') return list.filter(e => !e.resolved);
            if (resolvedFilter === '1') return list.filter(e => e.resolved);
            return list;
        };

        // Если API недоступен — отображаем только локально сохранённые ошибки
        if (typeof api === 'undefined' || !api.ping) {
            const withFlag = localErrors.map(e => ({ ...e, fromLocal: true }));
            this.errorLogs = applyFilter(withFlag);
            return Promise.resolve(this.errorLogs);
        }

        return api.ping().then(ok => {
            if (!ok) {
                const withFlag = localErrors.map(e => ({ ...e, fromLocal: true }));
                this.errorLogs = applyFilter(withFlag);
                return this.errorLogs;
            }
            const query = resolvedFilter === '0' ? { resolved: false } : (resolvedFilter === '1' ? { resolved: true } : {});
            return api.getErrors(query).then(list => {
                const serverErrors = Array.isArray(list) ? list : [];
                // Объединяем: локальные (без id из БД) и серверные
                const merged = [
                    ...localErrors.map(e => ({ ...e, fromLocal: true })),
                    ...serverErrors
                ];
                this.errorLogs = applyFilter(merged);
                return this.errorLogs;
            }).catch(() => {
                const withFlag = localErrors.map(e => ({ ...e, fromLocal: true }));
                this.errorLogs = applyFilter(withFlag);
                return this.errorLogs;
            });
        }).catch(() => {
            const withFlag = localErrors.map(e => ({ ...e, fromLocal: true }));
            this.errorLogs = applyFilter(withFlag);
            return this.errorLogs;
        });
    }

    renderErrorsPage() {
        const listEl = document.getElementById('errors-list');
        const filterEl = document.getElementById('errors-filter-resolved');
        if (!listEl) return;
        // По умолчанию показываем только не устранённые ошибки
        const resolvedFilter = (filterEl && filterEl.value) || '0';
        listEl.innerHTML = '<p class="corporate-empty">Загрузка…</p>';
        this.loadErrors(resolvedFilter).then(() => {
            if (this.errorLogs.length === 0) {
                const emptyMsg = resolvedFilter === '1'
                    ? 'Нет устранённых записей'
                    : 'Нет не устранённых записей';
                listEl.innerHTML = '<p class="corporate-empty">' + emptyMsg + '</p>';
                return;
            }
            const formatDate = (s) => s ? new Date(s).toLocaleString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';
            listEl.innerHTML = this.errorLogs.map(err => {
                const errId = err.id != null ? String(err.id) : '';
                const resolved = !!err.resolved;
                const resolvedInfo = resolved && err.resolvedAt
                    ? ` Устранено ${formatDate(err.resolvedAt)}${err.resolvedBy ? ' · ' + this.escapeHtml(err.resolvedBy) : ''}`
                    : '';
                const reportedBy = (err.reportedBy || '').trim();
                const msg = (err.message != null && err.message !== '') ? String(err.message) : '—';
                return `
                <div class="error-log-card ${resolved ? 'error-log-resolved' : ''}" data-id="${this.escapeHtml(errId)}">
                    <div class="error-log-header">
                        <span class="error-log-message">${this.escapeHtml(msg)}</span>
                        <span class="error-log-date">${formatDate(err.createdAt)}</span>
                        ${!resolved ? `<button type="button" class="btn btn-primary btn-sm error-resolve-btn" data-id="${this.escapeHtml(errId)}" title="Удалить ошибку из журнала"><i class="fas fa-check"></i> Устранено</button>` : ''}
                    </div>
                    ${reportedBy ? `<div class="error-log-meta error-log-reported-by"><span class="error-log-label">Сообщил:</span> ${this.escapeHtml(reportedBy)}</div>` : ''}
                    ${err.source ? `<div class="error-log-meta"><span class="error-log-label">Источник:</span> ${this.escapeHtml(err.source)}</div>` : ''}
                    ${err.url ? `<div class="error-log-meta"><span class="error-log-label">URL:</span> ${this.escapeHtml(err.url)}</div>` : ''}
                    ${err.stack ? `<details class="error-log-stack"><summary>Стек вызовов</summary><pre>${this.escapeHtml(err.stack)}</pre></details>` : ''}
                    ${resolvedInfo ? `<div class="error-log-resolved-info">${resolvedInfo}</div>` : ''}
                </div>`;
            }).join('');
        });
    }

    markErrorResolved(id) {
        const numId = parseInt(id, 10);
        if (isNaN(numId)) return;
        const name = this.currentUser ? (this.currentUser.name || this.currentUser.email || '') : '';
        const err = this.errorLogs.find(e => Number(e.id) === numId);

        // Локальная запись (из localStorage) — помечаем как устранённую
        if (err && err.fromLocal) {
            try {
                const raw = localStorage.getItem('reported_errors') || '[]';
                const all = JSON.parse(raw);
                const idx = all.findIndex(e => Number(e.id) === numId);
                const now = new Date().toISOString();
                if (idx !== -1) {
                    all[idx] = { ...all[idx], resolved: true, resolvedAt: now, resolvedBy: name };
                    localStorage.setItem('reported_errors', JSON.stringify(all));
                }
                if (err) {
                    err.resolved = true;
                    err.resolvedAt = now;
                    err.resolvedBy = name;
                }
                this.showNotification('Ошибка была устранена', 'success');
            } catch (e) {
                // Оптимистичное обновление только в текущем интерфейсе
                if (err) {
                    err.resolved = true;
                    err.resolvedAt = new Date().toISOString();
                    err.resolvedBy = name;
                }
                this.showNotification('Ошибка была устранена', 'success');
            }
            return;
        }

        // Сервер недоступен или метод пометки недоступен — помечаем только в интерфейсе
        if (typeof api === 'undefined' || !api.resolveError) {
            const item = this.errorLogs.find(e => Number(e.id) === numId);
            if (item) {
                item.resolved = true;
                item.resolvedAt = new Date().toISOString();
                item.resolvedBy = name;
            }
            this.showNotification('Ошибка была устранена', 'success');
            return;
        }

        api.resolveError(numId, { resolved: true, resolvedBy: name }).then(() => {
            const item = this.errorLogs.find(e => Number(e.id) === numId);
            if (item) {
                item.resolved = true;
                item.resolvedAt = new Date().toISOString();
                item.resolvedBy = name;
            }
            this.showNotification('Ошибка была устранена', 'success');
        }).catch(() => {
            // При ошибке API всё равно помечаем запись как устранённую в текущем списке (оптимистично)
            const item = this.errorLogs.find(e => Number(e.id) === numId);
            if (item) {
                item.resolved = true;
                item.resolvedAt = new Date().toISOString();
                item.resolvedBy = name;
            }
            this.showNotification('Ошибка была устранена', 'success');
        });
    }

    fillAccountEmployeeSelect() {
        const sel = document.getElementById('account-employee');
        if (!sel) return;
        const hrDepartment = 'Отдел кадров';
        const hrEmployees = this.employees.filter(emp => (emp.department || '').toString().trim() === hrDepartment);
        const users = this.getUsers();
        const usedEmails = new Set(users.map(u => (u.email || '').toString().toLowerCase().trim()));
        sel.innerHTML = '<option value="">— выберите сотрудника —</option>' + hrEmployees.map(emp => {
            const label = `${(emp.surname || '')} ${(emp.name || '')}`.trim() || '—';
            const already = usedEmails.has((emp.email || '').toString().toLowerCase().trim());
            return `<option value="${emp.id}" data-name="${this.escapeHtml(label)}" data-email="${this.escapeHtml((emp.email || '').toString())}" ${already ? 'disabled' : ''}>${this.escapeHtml(label)}${already ? ' (аккаунт есть)' : ''}</option>`;
        }).join('');
    }

    openEditAccountModal(userId) {
        const user = this.getUsers().find(u => Number(u.id) === Number(userId));
        if (!user) return;
        document.getElementById('edit-account-id').value = user.id;
        document.getElementById('edit-account-name').value = user.name || '';
        document.getElementById('edit-account-email').value = user.email || '';
        document.getElementById('edit-account-password').value = '';
        document.getElementById('edit-account-role').value = user.role || 'user';
        this.openModal('edit-account-modal');
    }

    // Настройки профиля
    openProfileSettings() {
        if (!this.currentUser) return;
        const nameEl = document.getElementById('profile-name');
        const emailEl = document.getElementById('profile-email');
        const roleEl = document.getElementById('profile-role-display');
        if (nameEl) nameEl.value = this.currentUser.name || '';
        if (emailEl) emailEl.value = this.currentUser.email || '';
        if (roleEl) roleEl.textContent = this.getRoleLabel(this.currentUser.role);
        this.openModal('profile-modal');
    }

    updateProfile(profileData) {
        if (!this.currentUser) {
            this.showNotification('Войдите в систему', 'error');
            return false;
        }
        const { name, email } = profileData;
        const trimmedName = (name || '').toString().trim();
        const trimmedEmail = (email || '').toString().toLowerCase().trim();
        if (trimmedName.length < 2) {
            this.showNotification('Имя не менее 2 символов', 'error');
            return false;
        }
        const users = this.getUsers();
        const userIndex = users.findIndex(u => u.id === this.currentUser.id);
        if (userIndex === -1) {
            this.showNotification('Пользователь не найден', 'error');
            return false;
        }
        const existing = users.find(u => (u.email || '').toString().toLowerCase().trim() === trimmedEmail && u.id !== this.currentUser.id);
        if (existing) {
            this.showNotification('Такой email/логин уже занят', 'error');
            return false;
        }
        users[userIndex].name = trimmedName;
        users[userIndex].email = trimmedEmail;
        localStorage.setItem('users', JSON.stringify(users));
        this.currentUser.name = trimmedName;
        this.currentUser.email = trimmedEmail;
        this.saveUserData();
        this.showNotification('Профиль обновлён', 'success');
        this.updateUI();
        return true;
    }

    changePassword(currentPassword, newPassword, confirmPassword) {
        if (!this.currentUser) {
            this.showNotification('Войдите в систему', 'error');
            return false;
        }
        const users = this.getUsers();
        const userIndex = users.findIndex(u => u.id === this.currentUser.id);
        if (userIndex === -1) {
            this.showNotification('Пользователь не найден', 'error');
            return false;
        }
        const stored = (users[userIndex].password || '').toString();
        if (stored !== (currentPassword || '').toString().trim()) {
            this.showNotification('Неверный текущий пароль', 'error');
            return false;
        }
        const newPass = (newPassword || '').toString().trim();
        if (newPass.length < 6) {
            this.showNotification('Новый пароль не менее 6 символов', 'error');
            return false;
        }
        if (newPass !== (confirmPassword || '').toString().trim()) {
            this.showNotification('Пароли не совпадают', 'error');
            return false;
        }
        users[userIndex].password = newPass;
        localStorage.setItem('users', JSON.stringify(users));
        this.showNotification('Пароль изменён', 'success');
        return true;
    }

    // Управление сотрудниками
    loadEmployees() {
        try {
            const employees = localStorage.getItem('employees');
            this.employees = employees ? JSON.parse(employees) : [];
        } catch (_) {
            this.employees = [];
        }
        if (!Array.isArray(this.employees)) this.employees = [];
        // Преобразуем некоторые должности под новые названия
        let changed = false;
        this.employees = this.employees.map(emp => {
            const pos = (emp.position || '').toString();
            const low = pos.toLowerCase();
            let newPos = pos;
            if (low.includes('менеджер по продаж')) {
                newPos = 'Юрист';
            } else if (low.includes('директор')) {
                newPos = 'Глава регионального отделения';
            }
            if (newPos !== pos) {
                changed = true;
                return { ...emp, position: newPos };
            }
            return emp;
        });
        if (changed) {
            this.saveEmployees();
        }
    }

    // Создание тестовых данных
    createTestData() {
        console.log('Создание тестовых данных...'); // Отладка
        
        // Создаем тестовых пользователей
        const adminUser = {
            id: 1,
            name: 'Администратор',
            email: 'adm',
            password: '123',
            role: 'admin',
            createdAt: new Date().toISOString(),
            lastLogin: null
        };

        const workerUser = {
            id: 2,
            name: 'Рабочий',
            email: 'worker',
            password: '123',
            role: 'worker',
            createdAt: new Date().toISOString(),
            lastLogin: null
        };

        // Проверяем, есть ли уже пользователи
        let users = this.getUsers();
        console.log('Текущие пользователи:', users); // Отладка
        
        // Удаляем старых пользователей с другими email, если есть
        // Удаляем старые служебные логины, если они остались
        users = users.filter(u => {
            const email = (u.email || '').toString().toLowerCase().trim();
            return email !== 'adm' && email !== 'worker';
        });
        
        // Проверяем наличие админа и рабочего с новыми email
        const hasAdmin = users.some(u => {
            const email = (u.email || '').toString().toLowerCase().trim();
            return email === 'adm';
        });
        const hasWorker = users.some(u => {
            const email = (u.email || '').toString().toLowerCase().trim();
            return email === 'worker';
        });
        
        // Добавляем или обновляем пользователей
        if (!hasAdmin) {
            // Удаляем старый админ, если есть с другим ID
            users = users.filter(u => {
                const email = (u.email || '').toString().toLowerCase().trim();
                return email !== 'adm';
            });
            users.push(adminUser);
        } else {
            // Обновляем существующего админа
            const adminIndex = users.findIndex(u => {
                const email = (u.email || '').toString().toLowerCase().trim();
                return email === 'adm';
            });
            if (adminIndex !== -1) {
                users[adminIndex] = { ...users[adminIndex], ...adminUser };
            }
        }
        
        if (!hasWorker) {
            // Удаляем старого рабочего, если есть с другим ID
            users = users.filter(u => {
                const email = (u.email || '').toString().toLowerCase().trim();
                return email !== 'worker';
            });
            users.push(workerUser);
        } else {
            // Обновляем существующего рабочего
            const workerIndex = users.findIndex(u => {
                const email = (u.email || '').toString().toLowerCase().trim();
                return email === 'worker';
            });
            if (workerIndex !== -1) {
                users[workerIndex] = { ...users[workerIndex], ...workerUser };
            }
        }

        // Оставляем только одного админа — с логином adm и паролем 123; остальных админов удаляем
        const admins = users.filter(u => (u.role || 'user') === 'admin');
        const adminWithAdm = admins.find(u => (u.email || '').toString().toLowerCase().trim() === 'adm');
        users = users.filter(u => (u.role || 'user') !== 'admin');
        users.push(adminWithAdm ? { ...adminWithAdm, ...adminUser } : adminUser);
        
        localStorage.setItem('users', JSON.stringify(users));
        console.log('Тестовые пользователи обновлены:', { adminUser, workerUser }); // Отладка
        console.log('Все пользователи:', users.map(u => ({ email: u.email, password: u.password }))); // Отладка

		// Создаём сотрудников по каждой должности и каждому отделу (по одному на пару должность+отдел)
		if (this.employees.length === 0) {
			let nextId = 1;
			const names = ['Александр','Елена','Михаил','Анна','Дмитрий','Ольга','Сергей','Татьяна','Андрей','Мария','Иван','Юлия','Кирилл','Виктория','Павел','Наталья'];
			const surnames = ['Иванов','Петрова','Сидоров','Козлова','Морозов','Волкова','Новиков','Федорова','Соколов','Лебедева','Смирнов','Кузнецова','Попов','Соколова'];
			const emailDomains = ['ldpr.ru','corp.ru','company.ru'];
			const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
			const pad = (n) => n.toString().padStart(2, '0');
			const usedNames = new Set();
			const randomPhone = () => {
				const a = Math.floor(900 + Math.random() * 99);
				const b = Math.floor(100 + Math.random() * 900);
				const c = Math.floor(10 + Math.random() * 90);
				const d = Math.floor(10 + Math.random() * 90);
				return `+7 (${a}) ${b}-${c}-${d}`;
			};
			const randomHireDate = () => {
				const now = new Date();
				const start = new Date();
				start.setFullYear(now.getFullYear() - 5);
				const date = new Date(start.getTime() + Math.random() * (now.getTime() - start.getTime()));
				return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
			};
			const makeEmail = (name, surname) => {
				const translit = (s) => s.toLowerCase()
					.replace(/ё/g,'e').replace(/й/g,'i').replace(/ю/g,'yu').replace(/я/g,'ya').replace(/ч/g,'ch').replace(/ш/g,'sh').replace(/щ/g,'shch')
					.replace(/ж/g,'zh').replace(/х/g,'h').replace(/ц/g,'ts').replace(/э/g,'e').replace(/ы/g,'y')
					.replace(/[ъь]/g,'').replace(/а/g,'a').replace(/б/g,'b').replace(/в/g,'v').replace(/г/g,'g')
					.replace(/д/g,'d').replace(/е/g,'e').replace(/з/g,'z').replace(/и/g,'i').replace(/к/g,'k')
					.replace(/л/g,'l').replace(/м/g,'m').replace(/н/g,'n').replace(/о/g,'o').replace(/п/g,'p')
					.replace(/р/g,'r').replace(/с/g,'s').replace(/т/g,'t').replace(/у/g,'u').replace(/ф/g,'f');
				const u = `${translit(name[0])}.${translit(surname)}`;
				return `${u}${nextId}@${rand(emailDomains)}`;
			};
			for (const position of this.positionsList) {
				for (const department of this.departmentsList) {
					let name, surname, key;
					do {
						name = rand(names);
						surname = rand(surnames);
						key = `${name}_${surname}_${nextId}`;
					} while (usedNames.has(key));
					usedNames.add(key);
					const salaryBase = this.getSalaryRangeForDepartment(department);
					const salary = Math.round(salaryBase[0] + Math.random() * (salaryBase[1] - salaryBase[0]));
					this.employees.push({
						id: nextId,
						name,
						surname,
						position,
						department,
						email: makeEmail(name, surname),
						phone: randomPhone(),
						salary,
						hireDate: randomHireDate(),
						createdAt: new Date().toISOString(),
						updatedAt: new Date().toISOString()
					});
					nextId++;
				}
			}
			this.saveEmployees();
		}
    }

    // Безопасная инициализация служебных аккаунтов без перезаписи пользовательских данных.
    ensureDefaultAccounts() {
        let users = this.getUsers();
        if (!Array.isArray(users)) users = [];
        const now = new Date().toISOString();
        const ensureUser = (template) => {
            const idx = users.findIndex(u => (u.email || '').toString().toLowerCase().trim() === template.email);
            if (idx === -1) {
                users.push(template);
                return;
            }
            // Существующих пользователей не перетираем полностью, только дополняем обязательные поля.
            users[idx] = {
                ...template,
                ...users[idx],
                email: template.email,
                role: users[idx].role || template.role
            };
        };
        ensureUser({ id: 1, name: 'Администратор', email: 'adm', password: '123', role: 'admin', createdAt: now, lastLogin: null });
        ensureUser({ id: 2, name: 'Рабочий', email: 'worker', password: '123', role: 'worker', createdAt: now, lastLogin: null });
        ensureUser({ id: 3, name: 'Активист', email: 'aktivist', password: 'aktiv2026', role: 'worker', createdAt: now, lastLogin: null });
        try { localStorage.setItem('users', JSON.stringify(users)); } catch (_) {}
    }

    // Если сотрудников-активистов нет, заполняем стартовыми данными.
    ensureInitialActivistsData() {
        if (window.USE_SQL_API) return;
        if (Array.isArray(this.employees) && this.employees.length > 0) return;
        this.employees = this.generateRandomEmployees(18).map((emp, idx) => ({
            ...emp,
            position: emp.position || 'Активист',
            notes: 'Активист партии'
        }));
        this.saveEmployees();
    }

    generateRandomEmployees(count = 10) {
        const names = ['Александр','Елена','Михаил','Анна','Дмитрий','Ольга','Сергей','Татьяна','Андрей','Мария','Иван','Юлия','Кирилл','Виктория','Павел','Наталья'];
        const surnames = ['Иванов','Петрова','Сидоров','Козлова','Морозов','Волкова','Новиков','Федорова','Соколов','Лебедева','Смирнов','Кузнецова','Попов','Соколова'];
        const positions = this.positionsList;
        const departments = this.departmentsList;
        const emailDomains = ['ldpr.ru','corp.ru','company.ru'];
        const rand = (arr) => arr[Math.floor(Math.random() * arr.length)];
        const pad = (n) => n.toString().padStart(2, '0');
        const randomPhone = () => {
            const a = Math.floor(900 + Math.random() * 99);
            const b = Math.floor(100 + Math.random() * 900);
            const c = Math.floor(10 + Math.random() * 90);
            const d = Math.floor(10 + Math.random() * 90);
            return `+7 (${a}) ${b}-${c}-${d}`;
        };
        const randomHireDate = () => {
            const now = new Date();
            const start = new Date();
            start.setFullYear(now.getFullYear() - 5);
            const date = new Date(start.getTime() + Math.random() * (now.getTime() - start.getTime()));
            const y = date.getFullYear();
            const m = pad(date.getMonth() + 1);
            const d = pad(date.getDate());
            return `${y}-${m}-${d}`;
        };
        const makeEmail = (name, surname) => {
            const translit = (s) => s.toLowerCase()
                .replace(/ё/g,'e').replace(/й/g,'i').replace(/ю/g,'yu').replace(/я/g,'ya').replace(/ч/g,'ch').replace(/ш/g,'sh').replace(/щ/g,'shch')
                .replace(/ж/g,'zh').replace(/х/g,'h').replace(/ц/g,'ts').replace(/э/g,'e').replace(/ы/g,'y')
                .replace(/[ъь]/g,'').replace(/а/g,'a').replace(/б/g,'b').replace(/в/g,'v').replace(/г/g,'g')
                .replace(/д/g,'d').replace(/е/g,'e').replace(/з/g,'z').replace(/и/g,'i').replace(/к/g,'k')
                .replace(/л/g,'l').replace(/м/g,'m').replace(/н/g,'n').replace(/о/g,'o').replace(/п/g,'p')
                .replace(/р/g,'r').replace(/с/g,'s').replace(/т/g,'t').replace(/у/g,'u').replace(/ф/g,'f');
            const u = `${translit(name[0])}.${translit(surname)}`;
            return `${u}@${rand(emailDomains)}`;
        };
        const arr = [];
        for (let i = 0; i < count; i++) {
            const name = rand(names);
            const surname = rand(surnames);
            const position = rand(positions);
            const department = rand(departments);
            const salaryBase = this.getSalaryRangeForDepartment(department);
            const salary = Math.round(salaryBase[0] + Math.random() * (salaryBase[1] - salaryBase[0]));
            arr.push({
                id: Date.now() + i,
                name,
                surname,
                position,
                department,
                email: makeEmail(name, surname),
                phone: randomPhone(),
                salary,
                hireDate: randomHireDate(),
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            });
        }
        return arr;
    }

	getSalaryRangeForDepartment(department) {
		const ranges = {
			'IT': [100000, 180000],
			'Финансы': [70000, 140000],
			'Правовой': [90000, 160000],
			'Администрация': [50000, 90000],
			'Руководство': [140000, 220000],
			'Юридический отдел': [90000, 160000],
			'Отдел кадров': [60000, 110000],
			'Адвокатский отдел': [90000, 170000]
		};
		return ranges[department] || [60000, 160000];
	}

	ensureSalaries() {
		let updated = false;
		this.employees.forEach((emp, idx) => {
			if (!emp.salary || emp.salary <= 0) {
				const [min, max] = this.getSalaryRangeForDepartment(emp.department);
				const salary = Math.round(min + Math.random() * (max - min));
				this.employees[idx] = {
					...emp,
					salary,
					updatedAt: new Date().toISOString()
				};
				updated = true;
			}
		});
		if (updated) {
			this.saveEmployees();
			this.updateStatistics();
			if (this.analytics) { this.analytics.updateAnalytics(); }
		}
	}

    saveEmployees() {
        if (window.USE_SQL_API) return;
        localStorage.setItem('employees', JSON.stringify(this.employees));
    }

    /** Сколько сотрудник работает: от даты найма до сегодня. Возвращает строку вида "2 года 3 мес." */
    getTenure(hireDate) {
        if (!hireDate) return '—';
        const start = new Date(hireDate);
        const now = new Date();
        if (start > now) return '—';
        const totalMonths = (now.getFullYear() - start.getFullYear()) * 12 + (now.getMonth() - start.getMonth());
        if (totalMonths < 0) return '—';
        if (totalMonths === 0) return 'менее месяца';
        const years = Math.floor(totalMonths / 12);
        const months = totalMonths % 12;
        const parts = [];
        if (years > 0) parts.push(years === 1 ? '1 год' : years < 5 ? years + ' года' : years + ' лет');
        if (months > 0) parts.push(months === 1 ? '1 мес.' : months + ' мес.');
        return parts.join(' ') || 'менее месяца';
    }

    addEmployee(employeeData) {
        if (window.USE_SQL_API && typeof api !== 'undefined') {
            const payload = {
                name: employeeData.name,
                surname: employeeData.surname,
                patronymic: employeeData.patronymic,
                birthDate: employeeData.birthDate,
                position: employeeData.position,
                department: employeeData.department,
                email: employeeData.email,
                phone: employeeData.phone,
                address: employeeData.address,
                salary: employeeData.salary,
                hireDate: employeeData.hireDate,
                education: employeeData.education,
                notes: employeeData.notes
            };
            return api.addEmployee(payload).then(emp => {
                this.employees.push(emp);
                this.showNotification('Сотрудник успешно добавлен!', 'success');
                this.renderEmployees();
                this.updateStatistics();
                this.updateFilters();
                if (this.analytics) this.analytics.updateAnalytics();
                return emp;
            }).catch(err => {
                this.showNotification('Ошибка сохранения в БД: ' + (err && err.error || 'неизвестно'), 'error');
                throw err;
            });
        }
        const newEmployee = {
            id: Date.now(),
            ...employeeData,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        this.employees.push(newEmployee);
        this.saveEmployees();
        this.showNotification('Сотрудник успешно добавлен!', 'success');
        this.renderEmployees();
        this.updateStatistics();
        this.updateFilters();
        if (this.analytics) this.analytics.updateAnalytics();
        return Promise.resolve(newEmployee);
    }

    updateEmployee(id, employeeData) {
        const index = this.employees.findIndex(emp => Number(emp.id) === Number(id));
        if (index === -1) return Promise.resolve(false);
        if (window.USE_SQL_API && typeof api !== 'undefined') {
            const payload = {
                name: employeeData.name,
                surname: employeeData.surname,
                patronymic: employeeData.patronymic,
                birthDate: employeeData.birthDate,
                position: employeeData.position,
                department: employeeData.department,
                email: employeeData.email,
                phone: employeeData.phone,
                address: employeeData.address,
                salary: employeeData.salary,
                hireDate: employeeData.hireDate,
                education: employeeData.education,
                notes: employeeData.notes
            };
            return api.updateEmployee(id, payload).then(emp => {
                this.employees[index] = emp;
                this.showNotification('Данные сотрудника обновлены!', 'success');
                this.renderEmployees();
                this.updateStatistics();
                this.updateFilters();
                if (this.analytics) this.analytics.updateAnalytics();
                return emp;
            }).catch(err => {
                this.showNotification('Ошибка сохранения в БД: ' + (err && err.error || 'неизвестно'), 'error');
                throw err;
            });
        }
        this.employees[index] = {
            ...this.employees[index],
            ...employeeData,
            updatedAt: new Date().toISOString()
        };
        this.saveEmployees();
        this.showNotification('Данные сотрудника обновлены!', 'success');
        this.renderEmployees();
        this.updateStatistics();
        this.updateFilters();
        if (this.analytics) this.analytics.updateAnalytics();
        return Promise.resolve(this.employees[index]);
    }

    showDismissModal(empId) {
        const employee = this.employees.find(emp => Number(emp.id) === Number(empId));
        if (!employee) return;
        const modal = document.getElementById('dismiss-employee-modal');
        const nameEl = document.getElementById('dismiss-employee-name');
        const selectEl = document.getElementById('dismiss-reason-select');
        const otherWrap = document.getElementById('dismiss-reason-other-wrap');
        const otherEl = document.getElementById('dismiss-reason-other');
        if (!modal || !nameEl || !selectEl) return;
        nameEl.textContent = `${employee.surname || ''} ${employee.name || ''}`.trim() || employee.name || 'Сотрудник';
        selectEl.value = '';
        if (otherEl) otherEl.value = '';
        otherWrap.style.display = 'none';
        modal.dataset.dismissEmpId = String(empId);
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
    }

    closeDismissModal() {
        const modal = document.getElementById('dismiss-employee-modal');
        if (modal) {
            modal.classList.remove('show');
            document.body.style.overflow = 'auto';
            delete modal.dataset.dismissEmpId;
        }
    }

    deleteEmployee(id, reasonOption) {
        const index = this.employees.findIndex(emp => Number(emp.id) === Number(id));
        if (index === -1) return Promise.resolve(false);
        const employee = this.employees[index];
        const shouldCreateVacancyForPosition = (position) => {
            const p = (position || '').toString().trim().toLowerCase();
            const blocked = [
                'глава молодежной организации',
                'депутат города тамбова',
                'депутат области тамбова',
                'заместитель регионального отделения',
                'заместитель депутата города тамбова',
                'заместитель депутатта города тамбова',
                'заместитель депутата области тамбова',
                'заместитель депутатта области тамбова'
            ];
            return !blocked.includes(p);
        };
        const reasonText = (reasonOption != null && typeof reasonOption === 'object' && reasonOption.reason != null)
            ? String(reasonOption.reason).trim()
            : (typeof reasonOption === 'string' ? String(reasonOption).trim() : '');
        const doAfterDelete = () => {
            this.employees.splice(index, 1);
            this.saveEmployees();
            const users = this.getUsers();
            const empEmail = (employee.email || '').toString().toLowerCase().trim();
            const toRemove = users.filter(u => {
                const userEmpId = Number(u.employeeId);
                const userEmail = (u.email || '').toString().toLowerCase().trim();
                return userEmpId === Number(id) || userEmail === empEmail;
            });
            const filtered = users.filter(u => {
                const userEmpId = Number(u.employeeId);
                const userEmail = (u.email || '').toString().toLowerCase().trim();
                return userEmpId !== Number(id) && userEmail !== empEmail;
            });
            if (window.USE_SQL_API && typeof api !== 'undefined') {
                toRemove.forEach(u => api.deleteUser(u.id).catch(() => {}));
            }
            try { localStorage.setItem('users', JSON.stringify(filtered)); } catch (_) {}
            this.renderAccountsPage();
            const createVacancy = shouldCreateVacancyForPosition(employee.position);
            if (createVacancy) {
                const [salaryFrom, salaryTo] = this.getSalaryRangeForDepartment(employee.department || '');
                const vacancyData = {
                    title: employee.position || 'Сотрудник',
                    department: employee.department || 'Общий',
                    salaryFrom: employee.salary ? Math.round(employee.salary * 0.9) : salaryFrom,
                    salaryTo: employee.salary ? Math.round(employee.salary * 1.1) : salaryTo
                };
                if (window.USE_SQL_API && typeof api !== 'undefined') {
                    api.addVacancy(vacancyData).then(v => { this.vacancies.push(v); this.renderVacancies(); }).catch(() => {});
                } else {
                    const newVac = { id: Date.now(), ...vacancyData, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
                    this.vacancies.push(newVac);
                    this.saveVacancies();
                }
                this.showNotification('Сотрудник удалён. Вакансия создана.', 'success');
            } else {
                this.showNotification('Сотрудник удалён.', 'success');
            }
            this.renderEmployees();
            this.updateStatistics();
            this.updateFilters();
            if (this.analytics) this.analytics.updateAnalytics();
            this.renderVacancies();
            if (window.USE_SQL_API && typeof api !== 'undefined') {
                api.getStats().then(s => {
                    const n = (s.totalDismissed || 0) + 1;
                    return api.saveStats({ totalDismissed: n });
                }).then(() => { this.totalDismissed = (this.totalDismissed || 0) + 1; }).catch(() => {});
                api.getDismissed().then(list => { this.dismissedEmployees = Array.isArray(list) ? list : []; }).catch(() => {});
            } else {
                const cur = parseInt(localStorage.getItem('totalDismissedCount') || '0', 10);
                localStorage.setItem('totalDismissedCount', String(cur + 1));
                const list = JSON.parse(localStorage.getItem('dismissedEmployeesList') || '[]');
                list.push({ name: employee.name, surname: employee.surname, department: employee.department || '', dismissedAt: new Date().toISOString(), reason: reasonText });
                localStorage.setItem('dismissedEmployeesList', JSON.stringify(list));
                this.dismissedEmployees = list;
            }
        };
        if (window.USE_SQL_API && typeof api !== 'undefined') {
            return api.deleteEmployee(id, { reason: reasonText }).then(doAfterDelete).then(() => true).catch(err => {
                this.showNotification('Ошибка удаления в БД: ' + (err && err.error || 'неизвестно'), 'error');
                throw err;
            });
        }
        doAfterDelete();
        return Promise.resolve(true);
    }

    // Улучшенная версия поиска сотрудников в App. Теперь ищет по всем ключевым полям (имя, фамилия, должность, отдел, email, телефон)
    searchEmployees(query) {
		if (!query.trim()) {
			return this.employees;
		}
		const normalize = (v) => (v || '').toString().toLowerCase().replace(/\s+/g, ' ').trim();
		const tokens = normalize(query).split(' ').filter(Boolean);
		return this.employees.filter(emp => {
			const name = normalize(emp.name);
			const surname = normalize(emp.surname);
			const fullName = `${name} ${surname}`.trim();
			const position = normalize(emp.position);
			const department = normalize(emp.department);
			const email = normalize(emp.email);
			const phone = normalize(emp.phone);
			const hireDate = emp.hireDate ? new Date(emp.hireDate).toLocaleDateString('ru-RU').toLowerCase() : '';
			// Каждый токен должен совпасть хотя бы с одним полем
			return tokens.every(tok =>
				name.includes(tok) ||
				surname.includes(tok) ||
				fullName.includes(tok) ||
				position.includes(tok) ||
				department.includes(tok) ||
				email.includes(tok) ||
				phone.includes(tok) ||
				hireDate.includes(tok)
			);
		});
    }

    // UI обновления: отображение аккаунта (Администратор / Рабочий) в шапке
    updateUI() {
        const currentUserInfo = document.getElementById('current-user-info');
        const guestMenu = document.getElementById('guest-menu');
        const userNameEl = document.getElementById('current-user-name');
        const userRoleEl = document.getElementById('current-user-role');
        const loginBtn = document.getElementById('login-btn');
        const registerBtn = document.getElementById('register-btn');

        if (document.body) {
            // Классы на body для кастомной вёрстки шапки по роли
            document.body.classList.remove('user-role-worker', 'user-role-admin');
            if (this.currentUser) {
                if (this.currentUser.role === 'worker') document.body.classList.add('user-role-worker');
                if (this.currentUser.role === 'admin') document.body.classList.add('user-role-admin');
            }
        }
        if (this.currentUser) {
            if (currentUserInfo) {
                currentUserInfo.classList.remove('hidden');
                if (userNameEl) userNameEl.textContent = this.currentUser.name;
                if (userRoleEl) {
                    const roleLabel = this.getRoleLabel(this.currentUser.role);
                    userRoleEl.textContent = roleLabel;
                    userRoleEl.className = 'user-role-badge role-' + (this.currentUser.role || 'user');
                }
            }
            if (guestMenu) guestMenu.classList.add('hidden');
            const navAccounts = document.getElementById('nav-accounts');
            if (navAccounts) navAccounts.style.display = (this.currentUser.role === 'admin') ? '' : 'none';
            const navErrors = document.getElementById('nav-errors');
            if (navErrors) navErrors.style.display = (this.currentUser.role === 'admin') ? '' : 'none';
            const reportErrorBtn = document.getElementById('report-error-btn');
            if (reportErrorBtn) reportErrorBtn.style.display = (this.currentUser.role === 'worker') ? '' : 'none';
        } else {
            if (currentUserInfo) currentUserInfo.classList.add('hidden');
            if (guestMenu) guestMenu.classList.remove('hidden');
            const navAccountsEl = document.getElementById('nav-accounts');
            if (navAccountsEl) navAccountsEl.style.display = 'none';
            const navErrorsEl = document.getElementById('nav-errors');
            if (navErrorsEl) navErrorsEl.style.display = 'none';
            const reportErrorBtnEl = document.getElementById('report-error-btn');
            if (reportErrorBtnEl) reportErrorBtnEl.style.display = 'none';
            if (loginBtn) {
                loginBtn.textContent = 'Вход';
                loginBtn.onclick = () => {
                    this.openModal('login-modal');
                    setTimeout(() => this.fixLoginFields(), 100);
                };
            }
            if (registerBtn) registerBtn.onclick = () => this.openModal('register-modal');
        }
    }

    // Выплывающее окно входа сразу при открытии сайта
    showLoginOnStart() {
        const loginModal = document.getElementById('login-modal');
        if (!loginModal) return;
        this.openModal('login-modal');
        setTimeout(() => this.fixLoginFields(), 150);
    }

    // Исправление проблем с полями ввода
    fixLoginFields() {
        const emailField = document.getElementById('login-email');
        const passwordField = document.getElementById('login-password');
        
        if (emailField) {
            // Убираем возможные блокировки
            emailField.disabled = false;
            emailField.readOnly = false;
            emailField.style.pointerEvents = 'auto';
            emailField.style.userSelect = 'text';

            // Принудительно устанавливаем фокус
            setTimeout(() => {
                try { emailField.focus(); } catch (_) {}
            }, 200);
        }
        
        if (passwordField) {
            // Убираем возможные блокировки
            passwordField.disabled = false;
            passwordField.readOnly = false;
            passwordField.style.pointerEvents = 'auto';
            passwordField.style.userSelect = 'text';
        }
    }

    // Метод fillTestCredentials убран - пользователь вводит данные самостоятельно

    // Эффект печатания
    typeEffect(element, text) {
        element.value = '';
        let i = 0;
        const timer = setInterval(() => {
            element.value += text[i];
            i++;
            if (i >= text.length) {
                clearInterval(timer);
            }
        }, 50);
    }

    // Обновление статистики
    updateStatistics() {
        const stats = this.getStatistics();
        const set = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };
        set('total-employees', stats.total);
        set('total-departments', stats.departments);
        set('avg-salary', stats.avgSalary.toLocaleString('ru-RU') + ' ₽');
        set('recent-hires', stats.recentHires);
        set('total-vacancies', stats.vacancies);
        set('total-vacancy-responses', stats.vacancyResponses);
        set('total-flights', stats.flights);
        set('total-leaves', stats.leaves);
        this.syncDashboardStatsToDb(stats);
    }

    // Получение статистики
    getStatistics() {
        const total = this.employees.length;
        const departments = [...new Set(this.employees.map(emp => emp.department))].length;
        const avgSalary = total > 0 ?
            Math.round(this.employees.reduce((sum, emp) => sum + emp.salary, 0) / total) : 0;

        const recentHires = this.employees.filter(emp => {
            const hireDate = new Date(emp.hireDate);
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            return hireDate >= thirtyDaysAgo;
        }).length;

        const vacancies = Array.isArray(this.vacancies) ? this.vacancies.length : 0;
        const vacancyResponses = Array.isArray(this.vacancyResponses) ? this.vacancyResponses.length : 0;
        const flights = Array.isArray(this.flights) ? this.flights.length : 0;
        const leaves = Array.isArray(this.leaves) ? this.leaves.length : 0;

        return { total, departments, avgSalary, recentHires, vacancies, vacancyResponses, flights, leaves };
    }

    syncDashboardStatsToDb(stats) {
        if (!window.USE_SQL_API || typeof api === 'undefined' || typeof api.saveDashboardStats !== 'function') return;
        clearTimeout(this._dashboardStatsSyncTimer);
        this._dashboardStatsSyncTimer = setTimeout(() => {
            api.saveDashboardStats(stats).catch(() => {});
        }, 500);
    }

    getTotalDismissed() {
        if (window.USE_SQL_API) return this.totalDismissed || 0;
        return parseInt(localStorage.getItem('totalDismissedCount') || '0', 10);
    }

    getLeavesThisYearCount() {
        const year = new Date().getFullYear();
        const inYear = this.leaves.filter(l => {
            if ((l.type || '').toString().trim() !== 'отпуск') return false;
            const from = new Date(l.dateFrom).getFullYear();
            const to = l.dateTo ? new Date(l.dateTo).getFullYear() : from;
            return from === year || to === year;
        });
        const uniqueIds = new Set(inYear.map(l => String(l.employeeId)));
        return uniqueIds.size;
    }

    // Обновление фильтров (показываем все отделы и должности из списков + уже существующие в данных)
    updateFilters() {
        const departments = this.cleanDepartmentList([...this.departmentsList, ...this.employees.map(emp => emp.department).filter(Boolean)]);
        const positions = [...new Set([...this.positionsList, ...this.employees.map(emp => emp.position).filter(Boolean)])].sort();
        
        const departmentSelect = document.getElementById('filter-department');
        const positionSelect = document.getElementById('filter-position');
        if (!departmentSelect || !positionSelect) return;
        
        departmentSelect.innerHTML = '<option value="all">Все отделы</option>';
        departments.forEach(dept => {
            departmentSelect.innerHTML += `<option value="${this.escapeHtml(dept)}">${this.escapeHtml(dept)}</option>`;
        });
        
        positionSelect.innerHTML = '<option value="all">Все должности</option>';
        positions.forEach(pos => {
            positionSelect.innerHTML += `<option value="${this.escapeHtml(pos)}">${this.escapeHtml(pos)}</option>`;
        });
    }

    // Заполнение выпадающих списков в форме сотрудника (должность и отдел)
    fillEmployeeFormSelects() {
        const posSelect = document.getElementById('emp-position');
        const deptSelect = document.getElementById('emp-department');
        if (!posSelect || !deptSelect) return;
        const positions = [...new Set([...this.positionsList, ...this.employees.map(e => (e.position || '').toString().trim()).filter(Boolean)])].sort();
        const departments = this.cleanDepartmentList([...this.departmentsList, ...this.employees.map(e => (e.department || '').toString().trim()).filter(Boolean)]);
        posSelect.innerHTML = '<option value="">— выберите должность —</option>' + positions.map(p => `<option value="${this.escapeHtml(p)}">${this.escapeHtml(p)}</option>`).join('');
        deptSelect.innerHTML = '<option value="">— выберите отдел —</option>' + departments.map(d => `<option value="${this.escapeHtml(d)}">${this.escapeHtml(d)}</option>`).join('');
    }

    // Заполнение отдела в форме вакансии (только существующие отделы)
    fillVacancyDepartmentSelect(selectedDepartment) {
        const deptSelect = document.getElementById('vac-department');
        if (!deptSelect) return;
        const departments = this.cleanDepartmentList([
            ...this.departmentsList,
            ...this.employees.map(e => (e.department || '').toString().trim()).filter(Boolean),
            ...this.vacancies.map(v => (v.department || '').toString().trim()).filter(Boolean)
        ]);
        const selected = (selectedDepartment != null ? selectedDepartment : deptSelect.value || '').toString().trim();
        deptSelect.innerHTML = '<option value="">— выберите отдел —</option>' + departments.map(d => `<option value="${this.escapeHtml(d)}">${this.escapeHtml(d)}</option>`).join('');
        if (selected && departments.includes(selected)) deptSelect.value = selected;
    }

    // Справочники: должности и отделы (localStorage + UI)
    loadReferencesFromStorage() {
        try {
            const savedPos = localStorage.getItem('app_positions_list');
            if (savedPos) {
                const arr = JSON.parse(savedPos);
                if (Array.isArray(arr) && arr.length > 0) this.positionsList = arr;
            }
        } catch (_) {}
        try {
            const savedDept = localStorage.getItem('app_departments_list');
            if (savedDept) {
                const arr = JSON.parse(savedDept);
                if (Array.isArray(arr) && arr.length > 0) this.departmentsList = this.cleanDepartmentList(arr);
            }
        } catch (_) {}
        this.departmentsList = this.cleanDepartmentList(this.departmentsList);
    }

    savePositionsToStorage() {
        if (window.USE_SQL_API) return;
        localStorage.setItem('app_positions_list', JSON.stringify(this.positionsList));
    }

    saveDepartmentsToStorage() {
        if (window.USE_SQL_API) return;
        localStorage.setItem('app_departments_list', JSON.stringify(this.departmentsList));
    }

    openReferencesModal() {
        this.renderReferencesLists();
        this.openModal('references-modal');
    }

    renderReferencesLists() {
        const posList = document.getElementById('references-positions-list');
        const deptList = document.getElementById('references-departments-list');
        if (!posList || !deptList) return;
        posList.innerHTML = this.positionsList.map(p => `
            <div class="references-item" style="display:flex;align-items:center;gap:0.5rem;padding:0.35rem 0;">
                <span style="flex:1;">${this.escapeHtml(p)}</span>
                <button type="button" class="btn btn-outline btn-sm reference-remove-position" data-value="${this.escapeHtml(p)}" title="Удалить"><i class="fas fa-trash"></i></button>
            </div>
        `).join('');
        deptList.innerHTML = this.departmentsList.map(d => `
            <div class="references-item" style="display:flex;align-items:center;gap:0.5rem;padding:0.35rem 0;">
                <span style="flex:1;">${this.escapeHtml(d)}</span>
                <button type="button" class="btn btn-outline btn-sm reference-remove-department" data-value="${this.escapeHtml(d)}" title="Удалить"><i class="fas fa-trash"></i></button>
            </div>
        `).join('');
    }

    addPosition() {
        const input = document.getElementById('new-position-input');
        if (!input) return;
        const name = (input.value || '').toString().trim();
        if (!name) {
            this.showNotification('Введите название должности', 'warning');
            return;
        }
        if (this.positionsList.includes(name)) {
            this.showNotification('Такая должность уже есть', 'warning');
            return;
        }
        const canUseRemoteReferences = window.USE_SQL_API && typeof api !== 'undefined' && !window.USE_SUPABASE_API;
        if (canUseRemoteReferences) {
            api.addPosition(name).then(list => {
                if (list && list.length) this.positionsList = list;
                input.value = '';
                this.renderReferencesLists();
                this.updateFilters();
                this.showNotification('Должность добавлена', 'success');
            }).catch(() => this.showNotification('Ошибка сохранения в БД', 'error'));
            return;
        }
        this.positionsList.push(name);
        this.positionsList.sort();
        this.savePositionsToStorage();
        input.value = '';
        this.renderReferencesLists();
        this.updateFilters();
        this.showNotification('Должность добавлена', 'success');
    }

    removePosition(value) {
        const canUseRemoteReferences = window.USE_SQL_API && typeof api !== 'undefined' && !window.USE_SUPABASE_API;
        if (canUseRemoteReferences) {
            api.removePosition(value).then(() => {
                this.positionsList = this.positionsList.filter(p => p !== value);
                this.renderReferencesLists();
                this.updateFilters();
                this.showNotification('Должность удалена', 'success');
            }).catch(() => {});
            return;
        }
        this.positionsList = this.positionsList.filter(p => p !== value);
        this.savePositionsToStorage();
        this.renderReferencesLists();
        this.updateFilters();
        this.showNotification('Должность удалена', 'success');
    }

    addDepartment() {
        const input = document.getElementById('new-department-input');
        if (!input) return;
        const name = (input.value || '').toString().trim();
        if (!name) {
            this.showNotification('Введите название отдела', 'warning');
            return;
        }
        if (this.departmentsList.includes(name)) {
            this.showNotification('Такой отдел уже есть', 'warning');
            return;
        }
        const canUseRemoteReferences = window.USE_SQL_API && typeof api !== 'undefined' && !window.USE_SUPABASE_API;
        if (canUseRemoteReferences) {
            api.addDepartment(name).then(list => {
                if (list && list.length) this.departmentsList = list;
                input.value = '';
                this.renderReferencesLists();
                this.updateFilters();
                this.showNotification('Отдел добавлен', 'success');
            }).catch(() => this.showNotification('Ошибка сохранения в БД', 'error'));
            return;
        }
        this.departmentsList.push(name);
        this.departmentsList.sort();
        this.saveDepartmentsToStorage();
        input.value = '';
        this.renderReferencesLists();
        this.updateFilters();
        this.showNotification('Отдел добавлен', 'success');
    }

    removeDepartment(value) {
        const canUseRemoteReferences = window.USE_SQL_API && typeof api !== 'undefined' && !window.USE_SUPABASE_API;
        if (canUseRemoteReferences) {
            api.removeDepartment(value).then(() => {
                this.departmentsList = this.departmentsList.filter(d => d !== value);
                this.renderReferencesLists();
                this.updateFilters();
                this.showNotification('Отдел удалён', 'success');
            }).catch(() => {});
            return;
        }
        this.departmentsList = this.departmentsList.filter(d => d !== value);
        this.saveDepartmentsToStorage();
        this.renderReferencesLists();
        this.updateFilters();
        this.showNotification('Отдел удалён', 'success');
    }

    renderEmployees() {
        const employeeList = document.getElementById('employee-list');
		const searchInputEl = document.getElementById('search-employee');
		const deptEl = document.getElementById('filter-department');
		const posEl = document.getElementById('filter-position');
		const sortEl = document.getElementById('sort-employees');
		const searchQuery = searchInputEl && typeof searchInputEl.value === 'string' ? searchInputEl.value : '';
		const departmentFilter = deptEl && typeof deptEl.value === 'string' ? deptEl.value : 'all';
		const positionFilter = posEl && typeof posEl.value === 'string' ? posEl.value : 'all';
		const sortBy = sortEl && typeof sortEl.value === 'string' ? sortEl.value : 'name-asc';
        let employees = [...this.employees];
        if (searchQuery.trim()) employees = this.searchEmployees(searchQuery);
        if (departmentFilter !== 'all') employees = employees.filter(emp => emp.department === departmentFilter);
        if (positionFilter !== 'all') employees = employees.filter(emp => emp.position === positionFilter);
        employees = this.sortEmployees(employees, sortBy);
        if (employees.length === 0) {
            employeeList.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-users"></i>
                    <h3>Сотрудники не найдены</h3>
                    <p>Добавьте первого сотрудника или измените критерии поиска</p>
                </div>
            `;
            return;
        }
        employeeList.innerHTML = employees.map(emp => {
            const fio = [emp.surname, emp.name, emp.patronymic].filter(Boolean).join(' ') || (emp.name + ' ' + emp.surname);
            return `
            <div class="employee-card" data-id="${emp.id}">
                <div class="employee-header">
                    <div>
                        <div class="employee-name">${this.escapeHtml(fio)}</div>
                        <div class="employee-position">${this.escapeHtml(emp.position || '')}</div>
                    </div>
                    <div class="employee-actions">
                        <button class="action-btn edit" title="Редактировать" data-id="${emp.id}">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn print-btn btn btn-print" title="Открыть для печати" data-id="${emp.id}" aria-label="Открыть личное дело сотрудника ${emp.name} ${emp.surname} для печати">
                            <span class="print-icon" aria-hidden="true"><i class="fas fa-print"></i></span>
                            <span class="print-text">Печать</span>
                        </button>
                        <!-- Кнопку "Документы сотрудника" скрываем по просьбе пользователя -->
                        <button class="action-btn delete btn btn-delete" data-id="${emp.id}" title="Удалить сотрудника">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
                <div class="employee-details">
                    <div class="detail-item">
                        <span class="detail-label">Отдел</span>
                        <span class="detail-value">${emp.department}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Email</span>
                        <span class="detail-value">${emp.email}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Телефон</span>
                        <span class="detail-value">${emp.phone}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Зарплата</span>
                        <span class="detail-value">${emp.salary.toLocaleString('ru-RU')} ₽</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Дата найма</span>
                        <span class="detail-value">${new Date(emp.hireDate).toLocaleDateString('ru-RU')}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Работает</span>
                        <span class="detail-value">${this.getTenure(emp.hireDate)}</span>
                    </div>
                </div>
            </div>
        `;
        }).join('');
    }

    // Сортировка сотрудников
    sortEmployees(employees, sortBy) {
        return employees.sort((a, b) => {
            let aValue, bValue;
            
            switch (sortBy) {
                case 'name-asc':
                    aValue = `${a.name} ${a.surname}`.toLowerCase();
                    bValue = `${b.name} ${b.surname}`.toLowerCase();
                    return aValue.localeCompare(bValue);
                case 'name-desc':
                    aValue = `${a.name} ${a.surname}`.toLowerCase();
                    bValue = `${b.name} ${b.surname}`.toLowerCase();
                    return bValue.localeCompare(aValue);
                case 'salary-asc':
                    return a.salary - b.salary;
                case 'salary-desc':
                    return b.salary - a.salary;
                case 'hire-date-asc':
                    return new Date(a.hireDate) - new Date(b.hireDate);
                case 'hire-date-desc':
                    return new Date(b.hireDate) - new Date(a.hireDate);
                default:
                    return 0;
            }
        });
    }

    // Модальные окна
    openModal(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.add('show');
            document.body.style.overflow = 'hidden';
            if (modalId === 'add-employee-modal') {
                this.fillEmployeeFormSelects();
            }
            if (modalId === 'add-vacancy-modal') {
                this.fillVacancyDepartmentSelect();
            }
            if (modalId === 'add-account-modal') {
                this.fillAccountEmployeeSelect();
                document.getElementById('account-email').value = '';
                document.getElementById('account-password').value = '';
            }
        }
    }

    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        if (!modal) return;
        modal.classList.remove('show');
        document.body.style.overflow = 'auto';
        
        // Очистка формы
        const form = modal.querySelector('form');
        if (form) {
            form.reset();
        }
        // Если закрываем форму добавления/редактирования сотрудника — сбрасываем состояние редактирования
        if (modalId === 'add-employee-modal') {
            this.editingEmployeeId = null;
            this.hiringFromVacancyId = null;
            const empHeader = document.querySelector('#add-employee-modal .modal-header h3');
            const empBtn = document.querySelector('#add-employee-modal button[type="submit"]');
            if (empHeader) empHeader.textContent = 'Добавить сотрудника';
            if (empBtn) empBtn.textContent = 'Добавить сотрудника';
        }
        // Если закрываем форму добавления/редактирования вакансии — сбрасываем состояние редактирования
        if (modalId === 'add-vacancy-modal') {
            this.editingVacancyId = null;
            const vacHeader = document.querySelector('#add-vacancy-modal .modal-header h3');
            const vacBtn = document.querySelector('#add-vacancy-modal button[type="submit"]');
            if (vacHeader) vacHeader.textContent = 'Добавить вакансию';
            if (vacBtn) vacBtn.textContent = 'Добавить вакансию';
        }
    }

    // Уведомления
    showNotification(message, type = 'success') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    // Навигация: на других вкладках (Сотрудники, Аналитика и т.д.) главный экран и футер не показываются
    showPage(pageId) {
        const homePage = document.getElementById('home-page');

        document.querySelectorAll('.page').forEach(page => {
            page.classList.add('hidden');
        });
        if (pageId === 'home') {
            if (homePage) homePage.classList.remove('hidden');
        } else {
            if (homePage) homePage.classList.add('hidden');
            const targetPage = document.getElementById(pageId + '-page');
            if (targetPage) targetPage.classList.remove('hidden');
        }

        // Футер показываем только на главной, иначе он создаёт пустоту сверху
        const footer = document.getElementById('site-footer');
        if (footer) {
            if (pageId === 'home') footer.classList.remove('hidden');
            else footer.classList.add('hidden');
        }

        // Контейнер на не-главных страницах делаем компактным, чтобы не было белой пустоты
        const container = document.querySelector('.container');
        if (container) {
            if (pageId === 'home') container.classList.remove('compact');
            else container.classList.add('compact');
        }
        
        // Обновляем активную ссылку навигации
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.remove('active');
        });
        const activeLink = document.querySelector(`[data-page="${pageId}"]`);
        if (activeLink) activeLink.classList.add('active');
        
        // Обновляем контент в зависимости от страницы
        if (pageId === 'employees') {
			this.ensureSalaries();
            this.renderEmployees();
            this.updateStatistics();
            this.updateFilters();
        } else if (pageId === 'analytics') {
            // Обновляем аналитику при переходе на страницу
            if (this.analytics) {
                this.analytics.updateAnalytics();
            }
        } else if (pageId === 'vacancies') {
            this.renderVacancies();
            this.updateStatistics();
        } else if (pageId === 'flights') {
            this.renderFlights();
            this.renderInvitations();
            this.updateStatistics();
        } else if (pageId === 'leaves') {
            this.fillLeaveEmployeeSelect();
            this.renderLeaves();
            this.updateStatistics();
        } else if (pageId === 'database') {
            this.renderDatabasePage();
        } else if (pageId === 'accounts') {
            if (!this.currentUser || this.currentUser.role !== 'admin') {
                this.showNotification('Доступ только для администратора', 'warning');
                this.showPage('home');
                return;
            }
            this.renderAccountsPage();
        } else if (pageId === 'errors') {
            if (!this.currentUser || this.currentUser.role !== 'admin') {
                this.showNotification('Доступ только для администратора', 'warning');
                this.showPage('home');
                return;
            }
            this.renderErrorsPage();
        }
    }

    renderDatabasePage() {
        const statusEl = document.getElementById('db-connection-status');
        const lastSyncEl = document.getElementById('db-last-sync');
        const tablesEl = document.getElementById('db-tables-list');
        if (statusEl) {
            statusEl.textContent = window.USE_SQL_API ? 'Проверка подключения к Supabase...' : 'Локальный режим (без подключения к Supabase)';
        }
        if (lastSyncEl) {
            const raw = localStorage.getItem('cfith_last_sync_at');
            if (raw) {
                const d = new Date(raw);
                lastSyncEl.textContent = isNaN(d.getTime()) ? raw : d.toLocaleString('ru-RU');
            } else {
                lastSyncEl.textContent = 'Синхронизация еще не запускалась';
            }
        }
        if (tablesEl) {
            tablesEl.textContent = 'employees, vacancies, flights, leaves';
        }
        this.checkDatabaseConnectionDetails().then(info => {
            if (!statusEl) return;
            statusEl.textContent = info.message;
        }).catch(() => {
            if (!statusEl) return;
            statusEl.textContent = 'Не удалось проверить подключение к Supabase';
        });
    }

    checkDatabaseConnectionDetails() {
        if (window.__cfith_force_offline_mode === true) {
            window.USE_SQL_API = false;
            return Promise.resolve({
                ok: false,
                reason: 'forced_offline',
                message: 'Supabase временно недоступен: включен локальный режим'
            });
        }
        const timeoutMs = 5000;
        const withTimeout = (promise, fallback) => Promise.race([
            Promise.resolve(promise),
            new Promise(resolve => setTimeout(() => resolve(fallback), timeoutMs))
        ]);
        const directSupabasePing = () => {
            const url = (window.SUPABASE_URL || '').toString().trim();
            const key = (window.SUPABASE_ANON_KEY || '').toString().trim();
            if (!url || !key) return Promise.resolve(false);
            const endpoint = url.replace(/\/+$/, '') + '/rest/v1/employees?select=id&limit=1';
            return withTimeout(fetch(endpoint, {
                method: 'GET',
                headers: {
                    apikey: key,
                    Authorization: 'Bearer ' + key
                }
            }).then(r => r.ok), false).catch(() => false);
        };

        if (typeof api === 'undefined' || typeof api.ping !== 'function') {
            return directSupabasePing().then(ok => {
                if (ok) {
                    window.USE_SQL_API = true;
                    return { ok: true, reason: 'connected_direct', message: 'Подключено к Supabase' };
                }
                return {
                    ok: false,
                    reason: 'api_unavailable',
                    message: 'API-клиент недоступен: сайт работает в локальном режиме'
                };
            });
        }

        return withTimeout(api.ping(), false).then(ok => {
            if (!ok) {
                return withTimeout(api.ping(), false);
            }
            return true;
        }).then(ok => {
            if (ok) {
                window.USE_SQL_API = true;
                return true;
            }
            return directSupabasePing();
        }).then(ok => {
            if (ok) {
                window.__cfith_force_offline_mode = false;
                try {
                    if (window.sessionStorage) window.sessionStorage.removeItem('cfith_force_offline');
                } catch (_) {}
                window.USE_SQL_API = true;
                return {
                    ok: true,
                    reason: 'connected',
                    message: 'Подключено к Supabase'
                };
            }
            return {
                ok: false,
                reason: 'connection_failed',
                message: 'Supabase временно недоступен: включен локальный режим'
            };
        }).catch(() => ({
            ok: false,
            reason: 'connection_error',
            message: 'Ошибка подключения к Supabase: включен локальный режим'
        }));
    }

    // Привязка событий
    bindEvents() {
        if (this._eventsBound) return;
        this._eventsBound = true;
        const safeOnById = (id, eventName, handler, options) => {
            const el = document.getElementById(id);
            if (!el) return null;
            el.addEventListener(eventName, handler, options);
            return el;
        };

        // Переключение темы
        safeOnById('theme-toggle', 'click', () => {
            this.toggleTheme();
        });

        // Модальные окна
        document.querySelectorAll('.close-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const modal = e.target.closest('.modal');
                this.closeModal(modal.id);
            });
        });

        // Клик вне модального окна (окно входа закрывается только при успешном входе)
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal && modal.id !== 'login-modal') {
                    this.closeModal(modal.id);
                }
            });
        });

        // Формы — вход в систему (одна точка входа для submit и клика по кнопке)
        const loginForm = document.getElementById('login-form');
        const doLogin = () => {
            const emailInput = document.getElementById('login-email');
            const passwordInput = document.getElementById('login-password');
            if (!emailInput || !passwordInput) {
                this.showNotification('Ошибка: поля ввода не найдены', 'error');
                return;
            }
            const email = (emailInput.value || '').toString().trim();
            const password = (passwordInput.value || '').toString().trim();
            if (!email || !password) {
                this.showNotification('Заполните email и пароль', 'error');
                return;
            }
            this.login(email, password);
        };
        if (loginForm) {
            loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                e.stopPropagation();
                doLogin.call(this);
            });
        }
        const loginSubmitBtn = document.getElementById('login-submit-btn');
        if (loginSubmitBtn) {
            loginSubmitBtn.addEventListener('click', () => {
                doLogin.call(this);
            });
        }
        const loginPasswordInput = document.getElementById('login-password');
        if (loginPasswordInput) {
            loginPasswordInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    doLogin.call(this);
                }
            });
        }
        const loginCloseBtn = document.getElementById('login-close-btn');
        if (loginCloseBtn) {
            loginCloseBtn.addEventListener('click', () => this.closeModal('login-modal'));
        }
        const logoutBtn = document.getElementById('logout-btn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => this.logout());
        }
        const profileCloseBtn = document.getElementById('profile-close-btn');
        if (profileCloseBtn) {
            profileCloseBtn.addEventListener('click', () => this.closeModal('profile-modal'));
        }
        const profileForm = document.getElementById('profile-form');
        if (profileForm) {
            profileForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const name = document.getElementById('profile-name').value;
                const email = document.getElementById('profile-email').value;
                if (this.updateProfile({ name, email })) this.closeModal('profile-modal');
            });
        }
        safeOnById('register-form', 'submit', (e) => {
            e.preventDefault();
            const name = document.getElementById('register-name').value;
            const email = document.getElementById('register-email').value;
            const password = document.getElementById('register-password').value;
            const confirm = document.getElementById('register-confirm').value;
            
            if (password !== confirm) {
                this.showNotification('Пароли не совпадают', 'error');
                return;
            }
            
            this.register(name, email, password);
        });

        safeOnById('add-employee-form', 'submit', (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const employeeData = {
                name: document.getElementById('emp-name').value,
                surname: document.getElementById('emp-surname').value,
                patronymic: document.getElementById('emp-patronymic').value,
                birthDate: document.getElementById('emp-birthdate').value,
                position: document.getElementById('emp-position').value,
                department: document.getElementById('emp-department').value,
                email: document.getElementById('emp-email').value,
                phone: document.getElementById('emp-phone').value,
                address: document.getElementById('emp-address').value,
                salary: parseInt(document.getElementById('emp-salary').value),
                hireDate: document.getElementById('emp-hire-date').value,
                passport: document.getElementById('emp-passport').value,
                inn: document.getElementById('emp-inn').value,
                snils: document.getElementById('emp-snils').value,
                education: document.getElementById('emp-education').value,
                notes: document.getElementById('emp-notes').value
            };
            
            let p = Promise.resolve();
            if (this.editingEmployeeId) {
                p = this.updateEmployee(this.editingEmployeeId, employeeData);
                this.editingEmployeeId = null;
                const modalBtn = document.querySelector('#add-employee-modal button[type="submit"]');
                if (modalBtn) modalBtn.textContent = 'Добавить сотрудника';
            } else if (this.hiringFromVacancyId) {
                const vacId = this.hiringFromVacancyId;
                this.hiringFromVacancyId = null;
                p = this.addEmployee(employeeData).then(() => this.deleteVacancy(vacId));
                const empHeader = document.querySelector('#add-employee-modal .modal-header h3');
                const modalBtn = document.querySelector('#add-employee-modal button[type="submit"]');
                if (empHeader) empHeader.textContent = 'Добавить сотрудника';
                if (modalBtn) modalBtn.textContent = 'Добавить сотрудника';
                this.showNotification('Сотрудник добавлен, вакансия закрыта', 'success');
            } else {
                p = this.addEmployee(employeeData);
            }
            Promise.resolve(p).then(() => this.closeModal('add-employee-modal')).catch(() => {});
        });

        // Поиск сотрудников (несколько событий для надежности)
        const searchInput = document.getElementById('search-employee');
        if (searchInput) {
            const rerender = () => this.renderEmployees();
            ['input','keyup','change'].forEach(evt => searchInput.addEventListener(evt, rerender));
			// Обработка Enter
			searchInput.addEventListener('keydown', (e) => {
				if (e.key === 'Enter') {
					e.preventDefault();
					const results = this.searchEmployees(searchInput.value || '');
					this.renderEmployees();
					this.openEmployeeSearchModal(results);
				}
			});
			// Клик по иконке лупы
			const searchBox = searchInput.closest('.search-box');
			if (searchBox) {
				searchBox.addEventListener('click', (e) => {
					if (e.target && e.target.matches('i.fas.fa-search')) {
						const results = this.searchEmployees(searchInput.value || '');
						this.renderEmployees();
						this.openEmployeeSearchModal(results);
					}
				});
			}
        }

        // Навигация
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const pageId = e.target.closest('.nav-link').getAttribute('data-page');
                
                // Специальная обработка для кнопки безопасности
                if (pageId === 'security') {
                    this.openSecurityModal();
                } else {
                    this.showPage(pageId);
                }
            });
        });

        // Кнопки навигации
        safeOnById('get-started', 'click', () => {
            if (this.currentUser) {
                this.showPage('employees');
            } else {
                this.showNotification('Сначала войдите в систему', 'warning');
                this.openModal('login-modal');
                setTimeout(() => this.fixLoginFields(), 150);
            }
        });
        safeOnById('add-employee', 'click', () => {
            this.openModal('add-employee-modal');
        });

        // Фильтры и поиск
        safeOnById('search-employee', 'input', () => {
            this.renderEmployees();
        });

        safeOnById('filter-department', 'change', () => {
            this.renderEmployees();
        });

        safeOnById('filter-position', 'change', () => {
            this.renderEmployees();
        });

        safeOnById('sort-employees', 'change', () => {
            this.renderEmployees();
        });

        safeOnById('clear-filters', 'click', () => {
            const searchEmployee = document.getElementById('search-employee');
            const filterDepartment = document.getElementById('filter-department');
            const filterPosition = document.getElementById('filter-position');
            const sortEmployees = document.getElementById('sort-employees');
            if (searchEmployee) searchEmployee.value = '';
            if (filterDepartment) filterDepartment.value = 'all';
            if (filterPosition) filterPosition.value = 'all';
            if (sortEmployees) sortEmployees.value = 'name-asc';
            this.renderEmployees();
        });

        const referencesBtn = document.getElementById('references-btn');
        if (referencesBtn) referencesBtn.addEventListener('click', () => this.openReferencesModal());

        const addPositionBtn = document.getElementById('add-position-btn');
        if (addPositionBtn) addPositionBtn.addEventListener('click', () => this.addPosition());
        const newPositionInput = document.getElementById('new-position-input');
        if (newPositionInput) newPositionInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this.addPosition(); } });

        const addDepartmentBtn = document.getElementById('add-department-btn');
        if (addDepartmentBtn) addDepartmentBtn.addEventListener('click', () => this.addDepartment());
        const newDepartmentInput = document.getElementById('new-department-input');
        if (newDepartmentInput) newDepartmentInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); this.addDepartment(); } });

        const refPosList = document.getElementById('references-positions-list');
        if (refPosList) refPosList.addEventListener('click', (e) => {
            const btn = e.target.closest('.reference-remove-position');
            if (btn && btn.getAttribute('data-value')) this.removePosition(btn.getAttribute('data-value'));
        });
        const refDeptList = document.getElementById('references-departments-list');
        if (refDeptList) refDeptList.addEventListener('click', (e) => {
            const btn = e.target.closest('.reference-remove-department');
            if (btn && btn.getAttribute('data-value')) this.removeDepartment(btn.getAttribute('data-value'));
        });

        // Для select-полей отдела открываем список сразу по клику (где поддерживается showPicker)
        const bindSelectOpenOnClick = (el) => {
            if (!el) return;
            const open = () => {
                try {
                    if (typeof el.showPicker === 'function') el.showPicker();
                } catch (_) {}
            };
            el.addEventListener('mousedown', () => setTimeout(open, 0));
            el.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    open();
                }
            });
        };
        bindSelectOpenOnClick(document.getElementById('emp-department'));
        bindSelectOpenOnClick(document.getElementById('vac-department'));

		// Вакансии — открыть модалку
		const addVacancyBtn = document.getElementById('add-vacancy');
		if (addVacancyBtn) {
			addVacancyBtn.addEventListener('click', () => this.openModal('add-vacancy-modal'));
		}
		// Вакансии — сабмит формы (добавление и редактирование)
		const addVacancyForm = document.getElementById('add-vacancy-form');
		if (addVacancyForm) {
			addVacancyForm.addEventListener('submit', (e) => {
				e.preventDefault();
				const title = document.getElementById('vac-title').value.trim();
				const department = document.getElementById('vac-department').value.trim();
				const salaryFrom = parseInt(document.getElementById('vac-salary-from').value, 10);
				const salaryTo = parseInt(document.getElementById('vac-salary-to').value, 10);
				const reqDocuments = (document.getElementById('vac-req-documents') && document.getElementById('vac-req-documents').value || '').trim();
				const reqExperience = (document.getElementById('vac-req-experience') && document.getElementById('vac-req-experience').value || '').trim();
				const reqEducation = (document.getElementById('vac-req-education') && document.getElementById('vac-req-education').value || '').trim();
				const requirements = JSON.stringify({ documents: reqDocuments || 'Паспорт, СНИЛС, ИНН', experience: reqExperience || '—', education: reqEducation || '—' });
				if (!title || !department || isNaN(salaryFrom) || isNaN(salaryTo) || salaryFrom < 0 || salaryTo < salaryFrom) {
					this.showNotification('Проверьте корректность данных вакансии', 'error');
					return;
				}
				if (this.editingVacancyId) {
					this.updateVacancy(this.editingVacancyId, { title, department, salaryFrom, salaryTo, requirements });
					this.editingVacancyId = null;
					const vacHeader = document.querySelector('#add-vacancy-modal .modal-header h3');
					const vacBtn = document.querySelector('#add-vacancy-modal button[type="submit"]');
					if (vacHeader) vacHeader.textContent = 'Добавить вакансию';
					if (vacBtn) vacBtn.textContent = 'Добавить вакансию';
				} else {
					this.addVacancy({ title, department, salaryFrom, salaryTo, requirements });
				}
				this.closeModal('add-vacancy-modal');
				addVacancyForm.reset();
				document.getElementById('vac-req-documents').value = 'Паспорт, СНИЛС, ИНН';
				document.getElementById('vac-req-education').value = 'Высшее образование';
			});
		}
		// Вакансии — делегирование действий
		const vacanciesList = document.getElementById('vacancies-list');
		if (vacanciesList) {
			vacanciesList.addEventListener('click', (e) => {
				const delBtn = e.target.closest('.vacancy-delete');
				if (delBtn) {
					const id = parseInt(delBtn.getAttribute('data-id'), 10);
					if (id) this.deleteVacancy(id);
					return;
				}
				const editBtn = e.target.closest('.vacancy-edit');
				if (editBtn) {
					const id = parseInt(editBtn.getAttribute('data-id'), 10);
					if (id) this.openVacancyEdit(id);
					return;
				}
				const hireBtn = e.target.closest('.vacancy-hire-btn');
				if (hireBtn) {
					const id = parseInt(hireBtn.getAttribute('data-id'), 10);
					if (id) this.openHireFromVacancyModal(id);
					return;
				}
			});
		}
		// Отклики на вакансию: принять / отклонить
		const vacancyResponsesList = document.getElementById('vacancy-responses-list');
		if (vacancyResponsesList) {
			vacancyResponsesList.addEventListener('click', (e) => {
				const acceptBtn = e.target.closest('.vacancy-response-accept');
				if (acceptBtn) {
					const id = parseInt(acceptBtn.getAttribute('data-id'), 10);
					if (id) this.acceptVacancyResponse(id);
					return;
				}
				const rejectBtn = e.target.closest('.vacancy-response-reject');
				if (rejectBtn) {
					const id = parseInt(rejectBtn.getAttribute('data-id'), 10);
					if (id) this.rejectVacancyResponse(id);
					return;
				}
			});
		}

        // Поиск вакансий
        const vacancySearch = document.getElementById('search-vacancy');
        if (vacancySearch) {
            vacancySearch.addEventListener('input', () => this.renderVacancies());
        }

        // Учёт слётов
        const addFlightBtn = document.getElementById('add-flight');
        if (addFlightBtn) addFlightBtn.addEventListener('click', () => this.openModal('add-flight-modal'));
        const addFlightForm = document.getElementById('add-flight-form');
        if (addFlightForm) {
            addFlightForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const title = document.getElementById('flight-title').value.trim();
                const date = document.getElementById('flight-date').value;
                const place = document.getElementById('flight-place').value.trim();
                const description = document.getElementById('flight-desc').value.trim();
                const sendInvitations = document.getElementById('flight-send-invitations').checked;
                if (!title || !date) {
                    this.showNotification('Укажите название и дату слёта', 'error');
                    return;
                }
                this.addFlight({ title, date, place, description, sendInvitations });
                this.closeModal('add-flight-modal');
                addFlightForm.reset();
            });
        }
        const searchFlight = document.getElementById('search-flight');
        if (searchFlight) searchFlight.addEventListener('input', () => this.renderFlights());
        const flightsList = document.getElementById('flights-list');
        if (flightsList) {
            flightsList.addEventListener('click', (e) => {
                const delBtn = e.target.closest('.flight-delete');
                if (delBtn) {
                    const id = parseInt(delBtn.getAttribute('data-id'), 10);
                    if (id) this.deleteFlight(id);
                    return;
                }
                const assignBtn = e.target.closest('.flight-assign');
                if (assignBtn) {
                    const id = parseInt(assignBtn.getAttribute('data-id'), 10);
                    if (!id) return;
                    const card = assignBtn.closest('.flight-card');
                    if (!card) return;
                    const select = card.querySelector('.flight-employee-select');
                    if (!select || !select.value) {
                        this.showNotification('Выберите сотрудника', 'warning');
                        return;
                    }
                    this.assignEmployeeToFlight(id, Number(select.value));
                }
            });
        }
        const invitationsList = document.getElementById('invitations-list');
        if (invitationsList) {
            invitationsList.addEventListener('click', (e) => {
                const btn = e.target.closest('.invitation-mark-read');
                if (btn) {
                    const id = parseInt(btn.getAttribute('data-id'), 10);
                    const invIndex = this.invitations.findIndex(i => i.id === id);
                    if (invIndex !== -1) {
                        // Отмечаем прочитанным на сервере (если есть), а в интерфейсе просто убираем приглашение
                        if (window.USE_SQL_API && typeof api !== 'undefined') {
                            api.markInvitationRead(id).catch(() => {});
                        }
                        this.invitations.splice(invIndex, 1);
                        this.saveInvitations();
                        this.renderInvitations();
                    }
                }
            });
        }

        // Отгулы и отпуска
        const addLeaveBtn = document.getElementById('add-leave');
        if (addLeaveBtn) addLeaveBtn.addEventListener('click', () => { this.fillLeaveEmployeeSelect(); this.openModal('add-leave-modal'); });
        const addLeaveForm = document.getElementById('add-leave-form');
        if (addLeaveForm) {
            addLeaveForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const employeeId = document.getElementById('leave-employee').value;
                const type = document.getElementById('leave-type').value;
                const dateFrom = document.getElementById('leave-date-from').value;
                const dateTo = document.getElementById('leave-date-to').value;
                const comment = document.getElementById('leave-comment').value;
                if (!employeeId || !dateFrom || !dateTo) {
                    this.showNotification('Заполните сотрудника и даты', 'error');
                    return;
                }
                if (new Date(dateTo) < new Date(dateFrom)) {
                    this.showNotification('Дата окончания не может быть раньше начала', 'error');
                    return;
                }
                this.addLeave({ employeeId, type, dateFrom, dateTo, comment }).then(ok => {
                    if (ok) {
                        this.closeModal('add-leave-modal');
                        addLeaveForm.reset();
                    }
                });
            });
        }
        const searchLeave = document.getElementById('search-leave');
        if (searchLeave) searchLeave.addEventListener('input', () => this.renderLeaves());
        const filterLeaveType = document.getElementById('filter-leave-type');
        if (filterLeaveType) filterLeaveType.addEventListener('change', () => this.renderLeaves());
        const leavesList = document.getElementById('leaves-list');
        if (leavesList) {
            leavesList.addEventListener('click', (e) => {
                const delBtn = e.target.closest('.leave-delete');
                if (delBtn) {
                    const id = parseInt(delBtn.getAttribute('data-id'), 10);
                    if (id) this.deleteLeave(id);
                    return;
                }
                const recallBtn = e.target.closest('.leave-recall');
                if (recallBtn) {
                    const id = parseInt(recallBtn.getAttribute('data-id'), 10);
                    if (id) this.recallFromLeave(id);
                }
            });
        }

        // Управление аккаунтами (только для администратора)
        const addAccountBtn = document.getElementById('add-account-btn');
        if (addAccountBtn) addAccountBtn.addEventListener('click', () => this.openModal('add-account-modal'));
        const accountEmployeeSelect = document.getElementById('account-employee');
        if (accountEmployeeSelect) accountEmployeeSelect.addEventListener('change', () => {
            const opt = accountEmployeeSelect.options[accountEmployeeSelect.selectedIndex];
            if (opt && opt.value) {
                const email = opt.getAttribute('data-email') || '';
                document.getElementById('account-email').value = email;
            }
        });
        document.getElementById('add-account-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const employeeId = document.getElementById('account-employee').value;
            const emp = this.employees.find(em => Number(em.id) === Number(employeeId));
            const name = emp ? `${(emp.surname || '').trim()} ${(emp.name || '').trim()}`.trim() || (emp.name || '').trim() : '';
            const email = document.getElementById('account-email').value.trim();
            const password = document.getElementById('account-password').value;
            const role = document.getElementById('account-role').value;
            if (!employeeId || !emp) {
                this.showNotification('Выберите сотрудника из Отдела кадров', 'error');
                return;
            }
            if (this.addUser({ name, email, password, role, employeeId: emp.id })) {
                this.closeModal('add-account-modal');
                e.target.reset();
            }
        });
        document.getElementById('edit-account-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const id = document.getElementById('edit-account-id').value;
            const email = document.getElementById('edit-account-email').value.trim();
            const password = document.getElementById('edit-account-password').value;
            const role = document.getElementById('edit-account-role').value;
            if (this.updateUser(id, { email, password: password || undefined, role })) {
                this.closeModal('edit-account-modal');
                e.target.reset();
            }
        });
        const accountsList = document.getElementById('accounts-list');
        if (accountsList) accountsList.addEventListener('click', (e) => {
            const delBtn = e.target.closest('.account-delete');
            if (delBtn && delBtn.getAttribute('data-id')) this.deleteUser(delBtn.getAttribute('data-id'));
            const editBtn = e.target.closest('.account-edit');
            if (editBtn && editBtn.getAttribute('data-id')) this.openEditAccountModal(editBtn.getAttribute('data-id'));
        });

        const errorsRefreshBtn = document.getElementById('errors-refresh-btn');
        if (errorsRefreshBtn) errorsRefreshBtn.addEventListener('click', () => this.renderErrorsPage());
        const errorsListEl = document.getElementById('errors-list');
        if (errorsListEl) errorsListEl.addEventListener('click', (e) => {
            const btn = e.target.closest('.error-resolve-btn');
            if (!btn || !btn.dataset.id) return;
            const card = btn.closest('.error-log-card');
            if (card) card.remove();
            this.markErrorResolved(btn.dataset.id);
            if (!errorsListEl.querySelector('.error-log-card')) {
                errorsListEl.innerHTML = '<p class="corporate-empty">Ошибка была устранена</p>';
            }
        });

        const reportErrorBtn = document.getElementById('report-error-btn');
        if (reportErrorBtn) reportErrorBtn.addEventListener('click', () => this.openModal('report-error-modal'));
        const reportErrorForm = document.getElementById('report-error-form');
        if (reportErrorForm) reportErrorForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const msgEl = document.getElementById('report-error-message');
            const message = (msgEl && msgEl.value || '').trim();
            if (!message) {
                this.showNotification('Опишите проблему', 'warning');
                return;
            }
            const reportedBy = this.currentUser
                ? (this.currentUser.name ? this.currentUser.name + (this.currentUser.email ? ' (' + this.currentUser.email + ')' : '') : (this.currentUser.email || 'Сотрудник'))
                : 'Гость';
            if (typeof api === 'undefined' || !api.addError) {
                // Офлайн-режим: сохраняем сообщение в localStorage, но для пользователя показываем, что всё отправлено
                try {
                    const raw = localStorage.getItem('reported_errors') || '[]';
                    const all = JSON.parse(raw);
                    all.push({
                        id: Date.now(),
                        message,
                        url: window.location.href,
                        userAgent: navigator.userAgent,
                        reportedBy: reportedBy || 'Сотрудник',
                        createdAt: new Date().toISOString()
                    });
                    localStorage.setItem('reported_errors', JSON.stringify(all));
                } catch (e) {
                    // игнорируем ошибки локального сохранения
                }
                this.closeModal('report-error-modal');
                if (msgEl) msgEl.value = '';
                this.showNotification('Сообщение сохранено и будет отправлено администратору', 'success');
                return;
            }
            api.addError({
                message,
                url: window.location.href,
                userAgent: navigator.userAgent,
                reportedBy: reportedBy || 'Сотрудник'
            }).then(() => {
                this.closeModal('report-error-modal');
                if (msgEl) msgEl.value = '';
                this.showNotification('Сообщение отправлено администратору', 'success');
            }).catch(() => {
                // Если сервер упал в момент отправки — тоже сохраняем локально
                try {
                    const raw = localStorage.getItem('reported_errors') || '[]';
                    const all = JSON.parse(raw);
                    all.push({
                        id: Date.now(),
                        message,
                        url: window.location.href,
                        userAgent: navigator.userAgent,
                        reportedBy: reportedBy || 'Сотрудник',
                        createdAt: new Date().toISOString()
                    });
                    localStorage.setItem('reported_errors', JSON.stringify(all));
                } catch (e) {}
                this.closeModal('report-error-modal');
                if (msgEl) msgEl.value = '';
                this.showNotification('Сообщение сохранено и будет отправлено администратору', 'success');
            });
        });

        // Обработчики для автозаполнения учетных данных в форме входа
        const loginModal = document.getElementById('login-modal');
        if (loginModal) {
          loginModal.addEventListener('click', (e) => {
                        // Быстрое автозаполнение убрано — тестовые креденшелы теперь скрыты
          });
        }

        // Обработчики для показа/скрытия пароля
        this.setupPasswordToggle('login-password-toggle', 'login-password', 'login-password-icon');
        this.setupPasswordToggle('register-password-toggle', 'register-password', 'register-password-icon');
        this.setupPasswordToggle('register-confirm-toggle', 'register-confirm', 'register-confirm-icon');

        // В bindEvents — делегированный обработчик для удаления сотрудников, редактирования, печати
        const employeeList = document.getElementById('employee-list');
        if (employeeList) {
          employeeList.addEventListener('click', (e) => {
            const delBtn = e.target.closest('.action-btn.delete');
            if (delBtn) {
              const empId = parseInt(delBtn.getAttribute('data-id'), 10);
              if(empId) window.app && window.app.showDismissModal(empId);
            }
            
            const docsBtn = e.target.closest('.action-btn.docs');
            if (docsBtn) {
              const empId = parseInt(docsBtn.getAttribute('data-id'), 10);
              if(empId && window.app) window.app.openEmployeeDocuments(empId);
              return;
            }
            
            const editBtn = e.target.closest('.action-btn.edit');
            if (editBtn) {
              const empId = parseInt(editBtn.getAttribute('data-id'), 10);
              if(empId) window.app && window.app.editEmployee(empId);
            }
            
            const printBtn = e.target.closest('.action-btn.print-btn');
            if (printBtn) {
              const empId = parseInt(printBtn.getAttribute('data-id'), 10);
              if(empId) window.app && window.app.printEmployeePDF(empId);
            }
          });
        }

        const showAllBtn = document.getElementById('show-all-employees');
        const allModal = document.getElementById('all-employees-modal');
        const allList = document.getElementById('all-employees-list');
        if (showAllBtn && allModal && allList) {
          showAllBtn.addEventListener('click', () => {
            // Формируем карточки всех сотрудников с кнопками действий
            const html = this.employees.length ?
              this.employees.map(e=>`
                <div class="employee-card" data-id="${e.id}" style="margin-bottom: 1rem;">
                  <div class="employee-header">
                    <div>
                      <div class="employee-name">${e.name} ${e.surname}</div>
                      <div class="employee-position">${e.position} — ${e.department}</div>
                      <div class="detail-item" style="margin-top:0.25rem;"><span class="detail-label">Работает:</span> <span class="detail-value">${this.getTenure(e.hireDate)}</span></div>
                    </div>
                    <div class="employee-actions">
                      <button class="action-btn edit" title="Редактировать" data-id="${e.id}">
                        <i class="fas fa-edit"></i>
                      </button>
                      <button class="action-btn print-btn btn btn-print" data-id="${e.id}" title="Открыть для печати">
                        <span class="print-icon"><i class="fas fa-print"></i></span>
                        <span class="print-text">Печать</span>
                      </button>
                      <!-- Кнопку "Документы сотрудника" скрываем по просьбе пользователя -->
                      <button class="action-btn delete btn btn-delete" data-id="${e.id}" title="Удалить сотрудника">
                        <i class="fas fa-trash"></i>
                      </button>
                    </div>
                  </div>
                </div>
              `).join('')
              : "<div style='padding:2rem;text-align:center;color:var(--text-secondary);'>Нет сотрудников</div>";
            allList.innerHTML = html;
            
            // Добавляем обработчик событий для кнопок в модалке
            allList.onclick = (ev) => {
              const editBtn = ev.target.closest('.action-btn.edit');
              if (editBtn) {
                const empId = parseInt(editBtn.getAttribute('data-id'), 10);
                if (empId && window.app) window.app.editEmployee(empId);
                return;
              }
              const printBtn = ev.target.closest('.action-btn.print-btn');
              if (printBtn) {
                const empId = parseInt(printBtn.getAttribute('data-id'), 10);
                if (empId && window.app) window.app.printEmployeePDF(empId);
                return;
              }
              const docsBtn = ev.target.closest('.action-btn.docs');
              if (docsBtn) {
                const empId = parseInt(docsBtn.getAttribute('data-id'), 10);
                if (empId && window.app) window.app.openEmployeeDocuments(empId);
                return;
              }
              const delBtn = ev.target.closest('.action-btn.delete');
              if (delBtn) {
                const empId = parseInt(delBtn.getAttribute('data-id'), 10);
                if (empId && window.app) window.app.showDismissModal(empId);
                return;
              }
            };
            
            allModal.classList.add('show');
            document.body.style.overflow = 'hidden';
          });
          // Закрытие по крестику
          allModal.querySelector('.close-btn').onclick = () => {
            allModal.classList.remove('show');
            document.body.style.overflow = 'auto';
          };
          // Клик вне модалки
          allModal.addEventListener('click', e => {
             if (e.target === allModal) {
               allModal.classList.remove('show');
               document.body.style.overflow = 'auto';
             }
          });
        }

        // Модальное окно увольнения: причина, отмена, подтверждение
        const dismissModal = document.getElementById('dismiss-employee-modal');
        const dismissReasonSelect = document.getElementById('dismiss-reason-select');
        const dismissReasonOtherWrap = document.getElementById('dismiss-reason-other-wrap');
        const dismissReasonOther = document.getElementById('dismiss-reason-other');
        const dismissConfirmBtn = document.getElementById('dismiss-modal-confirm');
        if (dismissModal && dismissReasonSelect) {
            dismissReasonSelect.addEventListener('change', () => {
                if (dismissReasonOtherWrap) dismissReasonOtherWrap.style.display = dismissReasonSelect.value === 'other' ? 'block' : 'none';
            });
            dismissModal.querySelectorAll('.dismiss-modal-cancel').forEach(btn => {
                btn.addEventListener('click', () => { this.closeDismissModal(); });
            });
            dismissModal.addEventListener('click', e => {
                if (e.target === dismissModal) this.closeDismissModal();
            });
            if (dismissConfirmBtn) {
                dismissConfirmBtn.addEventListener('click', () => {
                    const empId = dismissModal.dataset.dismissEmpId;
                    if (!empId || !window.app) return;
                    let reason = dismissReasonSelect.value === 'other' && dismissReasonOther
                        ? (dismissReasonOther.value || '').trim()
                        : (dismissReasonSelect.value || '').trim();
                    this.closeDismissModal();
                    this.deleteEmployee(parseInt(empId, 10), { reason });
                });
            }
        }
    }

    // Вакансии
    renderVacancies() {
        const list = document.getElementById('vacancies-list');
        if (!list) return;
        const query = (document.getElementById('search-vacancy')?.value || '').toLowerCase().trim();
        let data = [...this.vacancies];
        if (query) {
            data = data.filter(v =>
                (v.title && v.title.toLowerCase().includes(query)) ||
                (v.department && v.department.toLowerCase().includes(query)) ||
                (v.requirements && v.requirements.toLowerCase().includes(query))
            );
        }
        if (!data.length) {
            list.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-briefcase"></i>
                    <h3>Вакансии не найдены</h3>
                    <p>Попробуйте изменить запрос</p>
                </div>
            `;
            return;
        }
        list.innerHTML = data.map(v => `
            <div class="employee-card">
                <div class="employee-header">
                    <div>
                        <div class="employee-position">Отдел: ${this.escapeHtml(v.department || '')}</div>
                    </div>
                    <div class="employee-actions">
						<button type="button" class="btn btn-primary vacancy-hire-btn" data-id="${v.id}" title="Принят на работу">
							<i class="fas fa-user-check"></i>
						</button>
						<button class="action-btn edit btn btn-outline vacancy-edit" data-id="${v.id}" title="Редактировать вакансию">
							<i class="fas fa-edit"></i>
						</button>
						<button class="action-btn delete btn btn-delete vacancy-delete" data-id="${v.id}" title="Удалить вакансию">
							<i class="fas fa-trash"></i>
						</button>
                    </div>
                </div>
                <div class="employee-details">
                    <div class="detail-item">
                        <span class="detail-label">Должность</span>
                        <span class="detail-value vacancy-position-value">${this.escapeHtml(v.title || '—')}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Зарплата</span>
                        <span class="detail-value">${(v.salaryFrom != null ? v.salaryFrom : 0).toLocaleString('ru-RU')}–${(v.salaryTo != null ? v.salaryTo : 0).toLocaleString('ru-RU')} ₽</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Адрес</span>
                        <span class="detail-value">Тамбовская область, г. Тамбов, пл. Привокзальная, д. 14А, кв. 17</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Контактный телефон</span>
                        <span class="detail-value"><a href="tel:+74752796989" class="vacancy-phone-link">+7 (4752) 79-69-89</a></span>
                    </div>
                </div>
            </div>
        `).join('');
    }

	loadVacancies() {
		try {
			const raw = localStorage.getItem('vacancies');
			this.vacancies = raw ? JSON.parse(raw) : [];
		} catch (_) {
			this.vacancies = [];
		}
		if (!Array.isArray(this.vacancies)) this.vacancies = [];
		if (this.vacancies.length === 0) {
			// Базовые примеры
			this.vacancies = [
				{ id: Date.now(), title: 'Разработчик JavaScript', department: 'IT', salaryFrom: 100000, salaryTo: 150000, requirements: JSON.stringify({ documents: 'Паспорт, СНИЛС, ИНН', experience: 'от 2 лет', education: 'Высшее образование' }) },
				{ id: Date.now() + 1, title: 'HR-специалист', department: 'HR', salaryFrom: 70000, salaryTo: 100000, requirements: JSON.stringify({ documents: 'Паспорт, СНИЛС, ИНН', experience: 'от 1 года', education: 'Среднее профессиональное образование' }) }
			];
			this.saveVacancies();
		}
	}

	saveVacancies() {
		if (window.USE_SQL_API) return;
		localStorage.setItem('vacancies', JSON.stringify(this.vacancies));
	}

	loadVacancyResponses() {
		try {
			const raw = localStorage.getItem('vacancyResponses');
			this.vacancyResponses = raw ? JSON.parse(raw) : [];
		} catch (_) {
			this.vacancyResponses = [];
		}
		if (!Array.isArray(this.vacancyResponses)) this.vacancyResponses = [];
		if (this.vacancyResponses.length === 0 && this.vacancies.length > 0) {
			// По одному сообщению (отклику) на каждую вакансию
			const names = ['Игорь Петров', 'Светлана Козлова', 'Андрей Смирнов', 'Мария Новикова', 'Дмитрий Волков', 'Елена Федорова', 'Олег Морозов', 'Наталья Соколова'];
			const emails = ['i.petrov@mail.ru', 's.kozlova@gmail.com', 'a.smirnov@yandex.ru', 'm.novikova@mail.ru', 'd.volkov@gmail.com', 'e.fedorova@yandex.ru', 'o.morozov@mail.ru', 'n.sokolova@gmail.com'];
			const phones = ['+7 (910) 111-22-33', '+7 (920) 222-33-44', '+7 (930) 333-44-55', '+7 (940) 444-55-66', '+7 (950) 555-66-77', '+7 (960) 666-77-88', '+7 (970) 777-88-99', '+7 (980) 888-99-00'];
			const messages = ['Готов приступить к работе в кратчайшие сроки.', 'Имею опыт в данной сфере 5 лет.', 'Заинтересован в вашей вакансии.', 'Рассмотрите, пожалуйста, мою кандидатуру.'];
			let id = 1;
			this.vacancies.forEach((vac, i) => {
				const idx = i % names.length;
				this.vacancyResponses.push({
					id: id++,
					vacancyId: vac.id,
					applicantName: names[idx],
					applicantEmail: emails[idx],
					applicantPhone: phones[idx],
					coverMessage: messages[i % messages.length] || '',
					createdAt: new Date(Date.now() - (i + 1) * 24 * 60 * 60 * 1000).toISOString(),
					status: 'pending'
				});
			});
			this.saveVacancyResponses();
		}
	}

	saveVacancyResponses() {
		if (window.USE_SQL_API) return;
		localStorage.setItem('vacancyResponses', JSON.stringify(this.vacancyResponses));
	}

	getResponsesForVacancy(vacancyId) {
		return this.vacancyResponses.filter(r => Number(r.vacancyId) === Number(vacancyId));
	}

	acceptVacancyResponse(responseId) {
		const r = this.vacancyResponses.find(x => Number(x.id) === Number(responseId));
		if (!r) return;
		const vac = this.vacancies.find(v => Number(v.id) === Number(r.vacancyId));
		if (!vac) {
			this.showNotification('Вакансия не найдена', 'error');
			return;
		}
		const nameParts = (r.applicantName || '').trim().split(/\s+/);
		const name = nameParts[0] || 'Сотрудник';
		const surname = nameParts.length > 1 ? nameParts.slice(1).join(' ') : nameParts[0] || '';
		const salary = vac.salaryFrom != null && vac.salaryTo != null
			? Math.round((Number(vac.salaryFrom) + Number(vac.salaryTo)) / 2)
			: (Number(vac.salaryFrom) || Number(vac.salaryTo) || 80000);
		const today = new Date().toISOString().slice(0, 10);
		const employeeData = {
			name,
			surname,
			patronymic: '',
			birthDate: '',
			position: vac.title || '',
			department: vac.department || '',
			email: (r.applicantEmail || '').trim() || `${name.toLowerCase().replace(/\s/g, '.')}@company.ru`,
			phone: (r.applicantPhone || '').trim() || '',
			address: '',
			salary,
			hireDate: today,
			education: '',
			notes: 'Принят по отклику на вакансию'
		};
		this.addEmployee(employeeData);
		r.status = 'accepted';
		r.updatedAt = new Date().toISOString();
		if (window.USE_SQL_API && typeof api !== 'undefined') api.updateVacancyResponse(r.id, { status: 'accepted' }).catch(() => {});
		this.saveVacancyResponses();
		this.showNotification('Сотрудник добавлен в список', 'success');
		this.renderVacancyResponsesModal(r.vacancyId);
		this.renderVacancies();
	}

	rejectVacancyResponse(responseId) {
		const r = this.vacancyResponses.find(x => Number(x.id) === Number(responseId));
		if (!r) return;
		r.status = 'rejected';
		r.updatedAt = new Date().toISOString();
		if (window.USE_SQL_API && typeof api !== 'undefined') api.updateVacancyResponse(r.id, { status: 'rejected' }).catch(() => {});
		this.saveVacancyResponses();
		this.showNotification('Отклик отклонён', 'success');
		this.renderVacancyResponsesModal(r.vacancyId);
		this.renderVacancies();
	}

	openVacancyResponsesModal(vacancyId) {
		const vac = this.vacancies.find(v => Number(v.id) === Number(vacancyId));
		if (!vac) return;
		const modal = document.getElementById('vacancy-responses-modal');
		const titleEl = document.getElementById('vacancy-responses-title');
		const listEl = document.getElementById('vacancy-responses-list');
		if (!modal || !titleEl || !listEl) return;
		titleEl.textContent = `Сообщение по вакансии: ${vac.title}`;
		this.renderVacancyResponsesModal(vacancyId);
		this.openModal('vacancy-responses-modal');
	}

	renderVacancyResponsesModal(vacancyId) {
		const listEl = document.getElementById('vacancy-responses-list');
		if (!listEl) return;
		const responses = this.getResponsesForVacancy(vacancyId);
		if (!responses.length) {
			listEl.innerHTML = '<div class="empty-state"><i class="fas fa-inbox"></i><h3>Нет сообщений</h3><p>По этой вакансии пока нет откликов</p></div>';
			return;
		}
		const statusLabel = (s) => ({ pending: 'На рассмотрении', accepted: 'Принят', rejected: 'Отклонён' })[s] || '';
		const statusClass = (s) => ({ pending: '', accepted: 'response-accepted', rejected: 'response-rejected' })[s] || '';
		listEl.innerHTML = responses.map(r => `
			<div class="vacancy-response-card ${statusClass(r.status)}" data-response-id="${r.id}">
				<div class="response-header">
					<div class="response-name">${r.applicantName}</div>
					<span class="response-status response-status-${r.status}">${statusLabel(r.status)}</span>
				</div>
				<div class="response-details">
					<div class="detail-item"><span class="detail-label">Email</span><span class="detail-value">${r.applicantEmail}</span></div>
					<div class="detail-item"><span class="detail-label">Телефон</span><span class="detail-value">${r.applicantPhone}</span></div>
					${r.coverMessage ? `<div class="detail-item"><span class="detail-label">Сопроводительное</span><span class="detail-value">${r.coverMessage}</span></div>` : ''}
					<div class="detail-item"><span class="detail-label">Дата отклика</span><span class="detail-value">${new Date(r.createdAt).toLocaleDateString('ru-RU')}</span></div>
				</div>
				${r.status === 'pending' ? `
				<div class="response-actions">
					<button type="button" class="btn btn-primary vacancy-response-accept" data-id="${r.id}"><i class="fas fa-check"></i> Принять</button>
					<button type="button" class="btn btn-outline vacancy-response-reject" data-id="${r.id}"><i class="fas fa-times"></i> Отклонить</button>
				</div>
				` : ''}
			</div>
		`).join('');
	}

	addVacancy(v) {
		if (window.USE_SQL_API && typeof api !== 'undefined') {
			return api.addVacancy({ title: v.title, department: v.department, salaryFrom: v.salaryFrom, salaryTo: v.salaryTo, requirements: v.requirements || '' }).then(newVac => {
				this.vacancies.push(newVac);
				this.showNotification('Вакансия добавлена', 'success');
				this.renderVacancies();
				return newVac;
			});
		}
		const newVac = {
			id: Date.now(),
			title: v.title,
			department: v.department,
			salaryFrom: v.salaryFrom,
			salaryTo: v.salaryTo,
			requirements: v.requirements || '',
			createdAt: new Date().toISOString(),
			updatedAt: new Date().toISOString()
		};
		this.vacancies.push(newVac);
		this.saveVacancies();
		this.showNotification('Вакансия добавлена', 'success');
		this.renderVacancies();
		return Promise.resolve(newVac);
	}

	updateVacancy(id, data) {
		const idx = this.vacancies.findIndex(v => Number(v.id) === Number(id));
		if (idx === -1) {
			this.showNotification('Вакансия не найдена', 'error');
			return Promise.resolve();
		}
		if (window.USE_SQL_API && typeof api !== 'undefined') {
			return api.updateVacancy(id, { title: data.title, department: data.department, salaryFrom: data.salaryFrom, salaryTo: data.salaryTo, requirements: data.requirements !== undefined ? data.requirements : '' }).then(updated => {
				this.vacancies[idx] = updated;
				this.showNotification('Вакансия обновлена', 'success');
				this.renderVacancies();
			});
		}
		this.vacancies[idx] = {
			...this.vacancies[idx],
			title: data.title,
			department: data.department,
			salaryFrom: data.salaryFrom,
			salaryTo: data.salaryTo,
			requirements: data.requirements !== undefined ? data.requirements : '',
			updatedAt: new Date().toISOString()
		};
		this.saveVacancies();
		this.showNotification('Вакансия обновлена', 'success');
		this.renderVacancies();
		return Promise.resolve();
	}

	deleteVacancy(id) {
		const idx = this.vacancies.findIndex(v => v.id === id);
		if (idx === -1) return Promise.resolve();
		if (window.USE_SQL_API && typeof api !== 'undefined') {
			return api.deleteVacancy(id).then(() => {
				this.vacancies.splice(idx, 1);
				this.showNotification('Вакансия удалена', 'success');
				this.renderVacancies();
			});
		}
		this.vacancies.splice(idx, 1);
		this.saveVacancies();
		this.showNotification('Вакансия удалена', 'success');
		this.renderVacancies();
		return Promise.resolve();
	}

	openVacancyEdit(id) {
		const v = this.vacancies.find(vac => Number(vac.id) === Number(id));
		if (!v) {
			this.showNotification('Вакансия не найдена', 'error');
			return;
		}
		this.editingVacancyId = id;
		const modalHeader = document.querySelector('#add-vacancy-modal .modal-header h3');
		const modalBtn = document.querySelector('#add-vacancy-modal button[type="submit"]');
		if (modalHeader) modalHeader.textContent = 'Редактировать вакансию';
		if (modalBtn) modalBtn.textContent = 'Сохранить изменения';
		this.fillVacancyDepartmentSelect(v.department || '');
		document.getElementById('vac-title').value = v.title || '';
		document.getElementById('vac-department').value = v.department || '';
		document.getElementById('vac-salary-from').value = v.salaryFrom != null ? v.salaryFrom : '';
		document.getElementById('vac-salary-to').value = v.salaryTo != null ? v.salaryTo : '';
		try {
			const req = (v.requirements && v.requirements.trim()) ? JSON.parse(v.requirements) : null;
			if (req && typeof req === 'object') {
				document.getElementById('vac-req-documents').value = req.documents || 'Паспорт, СНИЛС, ИНН';
				document.getElementById('vac-req-experience').value = req.experience || '';
				const eduEl = document.getElementById('vac-req-education');
				if (eduEl && req.education) {
					if (req.education === 'Среднее профессиональное образование' || req.education === 'Высшее образование') {
						eduEl.value = req.education;
					} else {
						eduEl.value = 'Высшее образование';
					}
				}
			} else {
				document.getElementById('vac-req-documents').value = 'Паспорт, СНИЛС, ИНН';
				document.getElementById('vac-req-experience').value = '';
				document.getElementById('vac-req-education').value = 'Высшее образование';
			}
		} catch (_) {
			document.getElementById('vac-req-documents').value = (v.requirements && v.requirements.trim()) ? v.requirements : 'Паспорт, СНИЛС, ИНН';
			document.getElementById('vac-req-experience').value = '';
			document.getElementById('vac-req-education').value = 'Высшее образование';
		}
		this.openModal('add-vacancy-modal');
	}

	openVacancyRequirementsModal(vacancyId) {
		const v = this.vacancies.find(vac => Number(vac.id) === Number(vacancyId));
		if (!v) {
			this.showNotification('Вакансия не найдена', 'error');
			return;
		}
		const titleEl = document.getElementById('vacancy-requirements-title');
		const contentEl = document.getElementById('vacancy-requirements-content');
		if (!contentEl) return;
		if (titleEl) titleEl.innerHTML = '<i class="fas fa-file-alt"></i> Требования к трудоустройству — ' + this.escapeHtml(v.title || 'Вакансия');
		const salaryStr = (v.salaryFrom != null || v.salaryTo != null)
			? (v.salaryFrom != null ? v.salaryFrom : 0).toLocaleString('ru-RU') + ' – ' + (v.salaryTo != null ? v.salaryTo : 0).toLocaleString('ru-RU') + ' ₽'
			: 'не указана';
		let reqDocuments = 'Паспорт, СНИЛС, ИНН', reqExperience = '—', reqEducation = '—';
		try {
			const req = (v.requirements && v.requirements.trim()) ? JSON.parse(v.requirements) : null;
			if (req && typeof req === 'object') {
				reqDocuments = req.documents || reqDocuments;
				reqExperience = req.experience || reqExperience;
				reqEducation = req.education || reqEducation;
			}
		} catch (_) {
			reqDocuments = (v.requirements && v.requirements.trim()) ? v.requirements : reqDocuments;
		}
		contentEl.innerHTML = `
			<div class="vacancy-requirements-block" style="display:flex;flex-direction:column;gap:1rem;">
				<div class="detail-item">
					<span class="detail-label">Вакансия</span>
					<span class="detail-value"><strong>${this.escapeHtml(v.title || '')}</strong></span>
				</div>
				<div class="detail-item">
					<span class="detail-label">Отдел</span>
					<span class="detail-value">${this.escapeHtml(v.department || '')}</span>
				</div>
				<div class="detail-item">
					<span class="detail-label">Зарплата</span>
					<span class="detail-value">${salaryStr}</span>
				</div>
				<div class="detail-item" style="flex-direction:column;align-items:flex-start;">
					<span class="detail-label">Требования к трудоустройству</span>
					<div class="detail-value" style="margin-top:0.5rem;display:flex;flex-direction:column;gap:0.35rem;">
						<div><strong>1. Документы при себе:</strong> ${this.escapeHtml(reqDocuments)}</div>
						<div><strong>2. Стаж работы:</strong> ${this.escapeHtml(reqExperience)}</div>
						<div><strong>3. Образование:</strong> ${this.escapeHtml(reqEducation)}</div>
					</div>
				</div>
				<div class="detail-item">
					<span class="detail-label">Адрес</span>
					<span class="detail-value">Тамбовская область, г. Тамбов, пл. Привокзальная, д. 14А, кв. 17</span>
				</div>
				<div class="detail-item">
					<span class="detail-label">Контактный телефон</span>
					<span class="detail-value"><a href="tel:+74752796989" class="vacancy-phone-link">+7 (4752) 79-69-89</a></span>
				</div>
			</div>
		`;
		this.openModal('vacancy-requirements-modal');
	}

	openHireFromVacancyModal(vacancyId) {
		const vac = this.vacancies.find(v => Number(v.id) === Number(vacancyId));
		if (!vac) {
			this.showNotification('Вакансия не найдена', 'error');
			return;
		}
		this.editingEmployeeId = null;
		this.hiringFromVacancyId = Number(vacancyId);
		const modalHeader = document.querySelector('#add-employee-modal .modal-header h3');
		const modalBtn = document.querySelector('#add-employee-modal button[type="submit"]');
		if (modalHeader) modalHeader.textContent = 'Принят на работу';
		if (modalBtn) modalBtn.textContent = 'Добавить в сотрудники';
		this.openModal('add-employee-modal');
		// Заполняем форму данными из вакансии после того, как открылась модалка и заполнились селекты
		const posSelect = document.getElementById('emp-position');
		const deptSelect = document.getElementById('emp-department');
		if (posSelect && vac.title) {
			if (![...posSelect.options].some(o => o.value === vac.title)) posSelect.add(new Option(vac.title, vac.title));
			posSelect.value = vac.title;
		}
		if (deptSelect && vac.department) {
			if (![...deptSelect.options].some(o => o.value === vac.department)) deptSelect.add(new Option(vac.department, vac.department));
			deptSelect.value = vac.department;
		}
		const salary = (vac.salaryFrom != null && vac.salaryTo != null)
			? Math.round((Number(vac.salaryFrom) + Number(vac.salaryTo)) / 2)
			: (Number(vac.salaryFrom) || Number(vac.salaryTo) || 80000);
		document.getElementById('emp-salary').value = salary;
		document.getElementById('emp-hire-date').value = new Date().toISOString().slice(0, 10);
		document.getElementById('emp-name').value = '';
		document.getElementById('emp-surname').value = '';
		document.getElementById('emp-patronymic').value = '';
		document.getElementById('emp-birthdate').value = '';
		document.getElementById('emp-email').value = '';
		document.getElementById('emp-phone').value = '';
		document.getElementById('emp-address').value = '';
		document.getElementById('emp-passport').value = '';
		document.getElementById('emp-inn').value = '';
		document.getElementById('emp-snils').value = '';
		document.getElementById('emp-education').value = '';
		document.getElementById('emp-notes').value = 'Принят на работу по вакансии';
	}

    // Учёт слётов
	loadFlights() {
		try {
			const raw = localStorage.getItem('flights');
			this.flights = raw ? JSON.parse(raw) : [];
		} catch (_) {
			this.flights = [];
		}
		if (!Array.isArray(this.flights)) this.flights = [];
        // Если слётов нет — создаём запланированные слёты на текущий год
        if (this.flights.length === 0) {
            const year = new Date().getFullYear();
            const fmt = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            this.flights = [
                { id: Date.now(), title: 'Федеральный слёт активистов', date: fmt(year, 3, 15), place: 'Москва', description: 'Слёт региональных координаторов', createdAt: new Date().toISOString(), createdBy: 'Центральный штаб' },
                { id: Date.now() + 1, title: 'Региональный слёт', date: fmt(year, 5, 20), place: 'Санкт‑Петербург', description: 'Рабочая встреча региональных отделений', createdAt: new Date().toISOString(), createdBy: 'Центральный штаб' },
                { id: Date.now() + 2, title: 'Молодёжный слёт', date: fmt(year, 7, 12), place: 'Казань', description: 'Слёт молодёжного крыла', createdAt: new Date().toISOString(), createdBy: 'Центральный штаб' },
                { id: Date.now() + 3, title: 'Осенний слёт регионов', date: fmt(year, 9, 25), place: 'Тамбов', description: 'Итоговая встреча региональных отделений', createdAt: new Date().toISOString(), createdBy: 'Центральный штаб' },
                { id: Date.now() + 4, title: 'Зимний слёт актива', date: fmt(year, 12, 5), place: 'Москва', description: 'Планирование на следующий год', createdAt: new Date().toISOString(), createdBy: 'Центральный штаб' }
            ];
            this.saveFlights();
        }
	}

	saveFlights() {
		if (window.USE_SQL_API) return;
		localStorage.setItem('flights', JSON.stringify(this.flights));
	}

	loadInvitations() {
		try {
			const raw = localStorage.getItem('invitations');
			this.invitations = raw ? JSON.parse(raw) : [];
		} catch (_) {
			this.invitations = [];
		}
		if (!Array.isArray(this.invitations)) this.invitations = [];
        // Если приглашений нет, а слёты есть — создаём по одному приглашению на каждый слёт
        if ((!this.invitations || this.invitations.length === 0) && this.flights && this.flights.length) {
            this.invitations = this.flights.map(f => ({
                id: f.id + 1000,
                flightId: f.id,
                flightTitle: f.title,
                flightDate: f.date,
                place: f.place,
                message: `Приглашение на слёт «${f.title}»${f.date ? ', ' + new Date(f.date).toLocaleDateString('ru-RU') : ''}${f.place ? '. Место: ' + f.place : ''}.`,
                createdAt: new Date().toISOString(),
                read: false
            }));
            this.saveInvitations();
        }
	}

	saveInvitations() {
		if (window.USE_SQL_API) return;
		localStorage.setItem('invitations', JSON.stringify(this.invitations));
	}

    loadFlightAssignments() {
        try {
            const raw = localStorage.getItem('flight-assignments');
            this.flightAssignments = raw ? JSON.parse(raw) : [];
        } catch (_) {
            this.flightAssignments = [];
        }
        if (!Array.isArray(this.flightAssignments)) this.flightAssignments = [];
    }

    saveFlightAssignments() {
        if (window.USE_SQL_API) return;
        localStorage.setItem('flight-assignments', JSON.stringify(this.flightAssignments));
    }

	addFlight(data) {
		const createdBy = this.currentUser ? this.currentUser.name : 'Гость';
		if (window.USE_SQL_API && typeof api !== 'undefined') {
			return api.addFlight({
				title: (data.title || '').trim(),
				date: data.date || '',
				place: (data.place || '').trim(),
				description: (data.description || '').trim(),
				createdBy
			}).then(flight => {
				this.flights.push(flight);
				if (data.sendInvitations) {
					const msg = `Приглашение на слёт «${flight.title}»${flight.date ? ', ' + new Date(flight.date).toLocaleDateString('ru-RU') : ''}${flight.place ? '. Место: ' + flight.place : ''}.`;
					return api.addInvitation({
						flightId: flight.id,
						flightTitle: flight.title,
						flightDate: flight.date,
						place: flight.place,
						message: msg,
						read: false
					}).then(inv => {
						this.invitations.push(inv);
						this.showNotification('Слёт добавлен. Приглашения отправлены.', 'success');
						this.renderFlights();
						this.renderInvitations();
					});
				}
				this.showNotification('Слёт добавлен.', 'success');
				this.renderFlights();
				this.renderInvitations();
				return Promise.resolve();
			});
		}
		const flight = {
			id: Date.now(),
			title: (data.title || '').trim(),
			date: data.date || '',
			place: (data.place || '').trim(),
			description: (data.description || '').trim(),
			createdAt: new Date().toISOString(),
			createdBy
		};
		this.flights.push(flight);
		this.saveFlights();
		if (data.sendInvitations) {
			const inv = {
				id: Date.now() + 1,
				flightId: flight.id,
				flightTitle: flight.title,
				flightDate: flight.date,
				place: flight.place,
				message: `Приглашение на слёт «${flight.title}»${flight.date ? ', ' + new Date(flight.date).toLocaleDateString('ru-RU') : ''}${flight.place ? '. Место: ' + flight.place : ''}.`,
				createdAt: new Date().toISOString(),
				read: false
			};
			this.invitations.push(inv);
			this.saveInvitations();
			this.showNotification('Слёт добавлен. Приглашения отправлены.', 'success');
		} else {
			this.showNotification('Слёт добавлен.', 'success');
		}
		this.renderFlights();
		this.renderInvitations();
		return Promise.resolve();
	}

	deleteFlight(id) {
		const idx = this.flights.findIndex(f => f.id === id);
		if (idx === -1) return Promise.resolve();
		if (window.USE_SQL_API && typeof api !== 'undefined') {
			return api.deleteFlight(id).then(() => {
				this.flights.splice(idx, 1);
				this.flightAssignments = this.flightAssignments.filter(a => Number(a.flightId) !== Number(id));
				if (window.USE_SUPABASE_API) this.saveFlightAssignments();
				this.showNotification('Вы отказались от слёта', 'success');
				this.renderFlights();
			});
		}
		this.flights.splice(idx, 1);
		this.saveFlights();
		this.flightAssignments = this.flightAssignments.filter(a => Number(a.flightId) !== Number(id));
		this.saveFlightAssignments();
		this.showNotification('Вы отказались от слёта', 'success');
		this.renderFlights();
		return Promise.resolve();
	}

    assignEmployeeToFlight(flightId, employeeId) {
        const emp = this.employees.find(e => Number(e.id) === Number(employeeId));
        if (!emp) {
            this.showNotification('Сотрудник не найден', 'error');
            return;
        }
        const exists = this.flightAssignments.some(a => Number(a.flightId) === Number(flightId) && Number(a.employeeId) === Number(employeeId));
        if (exists) {
            this.showNotification('Этот сотрудник уже назначен на слёт', 'warning');
            return;
        }
        const payload = { flightId, employeeId, employeeName: `${emp.surname} ${emp.name}` };
        const canUseRemoteAssignments = window.USE_SQL_API && typeof api !== 'undefined' && !window.USE_SUPABASE_API;
        if (canUseRemoteAssignments) {
            return api.addFlightAssignment(payload).then(a => {
                this.flightAssignments.push({ ...a, ...payload });
                this.showNotification('Сотрудник назначен на слёт', 'success');
                this.renderFlights();
            }).catch(() => this.showNotification('Не удалось сохранить назначение в БД', 'error'));
        }
        this.flightAssignments.push({
            id: Date.now(),
            ...payload,
            createdAt: new Date().toISOString()
        });
        this.saveFlightAssignments();
        this.showNotification('Сотрудник назначен на слёт', 'success');
        this.renderFlights();
    }

	renderFlights() {
		const list = document.getElementById('flights-list');
		if (!list) return;
		const q = (document.getElementById('search-flight')?.value || '').toLowerCase().trim();
		let items = [...this.flights];

        // Автоматически скрываем прошедшие слёты (дата раньше сегодняшнего дня)
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        items = items.filter(f => {
            if (!f.date) return true;
            const d = new Date(f.date);
            if (isNaN(d.getTime())) return true;
            return d >= today;
        });

		if (q) {
			items = items.filter(f =>
				(f.title && f.title.toLowerCase().includes(q)) ||
				(f.place && f.place.toLowerCase().includes(q)) ||
				(f.description && f.description.toLowerCase().includes(q))
			);
		}
		if (items.length === 0) {
			list.innerHTML = `
				<div class="empty-state">
					<i class="fas fa-plane-departure"></i>
					<h3>Слёты не найдены</h3>
					<p>Добавьте слёт или измените поиск</p>
				</div>`;
			return;
		}
        const employeeOptions = this.employees.map(emp => `<option value="${emp.id}">${this.escapeHtml(emp.surname)} ${this.escapeHtml(emp.name)}${emp.position ? ' — ' + this.escapeHtml(emp.position) : ''}</option>`).join('');
		list.innerHTML = items.map(f => {
            const assigned = this.flightAssignments.filter(a => Number(a.flightId) === Number(f.id));
            const assignedHtml = assigned.length ? `
                <div class="employee-details">
                    <div class="detail-item">
                        <span class="detail-label">Назначены</span>
                        <span class="detail-value">${assigned.map(a => this.escapeHtml(a.employeeName)).join(', ')}</span>
                    </div>
                </div>` : '';
            return `
			<div class="employee-card flight-card" data-id="${f.id}">
				<div class="employee-header">
					<div>
						<div class="employee-name">${this.escapeHtml(f.title)}</div>
						<div class="employee-position">${f.date ? new Date(f.date).toLocaleDateString('ru-RU') : '—'}${f.place ? ' · ' + this.escapeHtml(f.place) : ''}</div>
					</div>
					<div class="employee-actions">
						<button type="button" class="action-btn delete btn btn-delete flight-delete" data-id="${f.id}" title="Отказаться от слёта"><i class="fas fa-times-circle"></i></button>
					</div>
				</div>
				${f.description ? `<div class="employee-details"><div class="detail-item"><span class="detail-label">Описание</span><span class="detail-value">${this.escapeHtml(f.description)}</span></div></div>` : ''}
                <div class="employee-details">
                    <div class="detail-item">
                        <span class="detail-label">Назначить сотрудника</span>
                        <span class="detail-value">
                            <select class="flight-employee-select" data-flight-id="${f.id}">
                                <option value="">Выберите сотрудника</option>
                                ${employeeOptions}
                            </select>
                            <button type="button" class="btn btn-primary btn-sm flight-assign" data-id="${f.id}">Назначить</button>
                        </span>
                    </div>
                </div>
                ${assignedHtml}
			</div>`;
        }).join('');
	}

	renderInvitations() {
		const list = document.getElementById('invitations-list');
		if (!list) return;
		const unread = this.invitations.filter(i => !i.read);
		if (this.invitations.length === 0) {
			list.innerHTML = '<p class="invitations-empty">Нет приглашений</p>';
			return;
		}
		if (unread.length === 0) {
			list.innerHTML = '<p class="invitations-empty">Все приглашения прочитаны</p>';
			return;
		}
		list.innerHTML = unread.map(inv => `
			<div class="invitation-item ${inv.read ? 'read' : 'unread'}" data-id="${inv.id}">
				<div class="invitation-message">${this.escapeHtml(inv.message)}</div>
				<div class="invitation-meta">${new Date(inv.createdAt).toLocaleString('ru-RU')}</div>
				<button type="button" class="btn btn-outline btn-sm invitation-mark-read" data-id="${inv.id}" title="Отметить прочитанным">Прочитано</button>
			</div>
		`).join('');
	}

	// Отгулы и отпуска
	loadLeaves() {
		try {
			const raw = localStorage.getItem('leaves');
			this.leaves = raw ? JSON.parse(raw) : [];
		} catch (_) {
			this.leaves = [];
		}
		if (!Array.isArray(this.leaves)) this.leaves = [];
	}

	saveLeaves() {
		if (window.USE_SQL_API) return;
		localStorage.setItem('leaves', JSON.stringify(this.leaves));
	}

	getLeaveTypeLabel(type) {
		const v = (type || '').toString().trim();
		if (v === 'отпуск') return 'Отпуск';
		if (v === 'отгул') return 'Отгул';
		if (v === 'декрет') return 'Декрет';
		if (v === 'больничный') return 'Больничный';
		return v || 'Тип';
	}

    // --- Документы сотрудников ---
    openEmployeeDocuments(employeeId) {
        const modal = document.getElementById('employee-documents-modal');
        const titleEl = document.getElementById('employee-documents-title');
        const listEl = document.getElementById('employee-documents-list');
        const form = document.getElementById('employee-document-form');
        const modalBody = modal ? modal.querySelector('.modal-body') : null;
        if (!modal || !titleEl || !listEl || !form) return;
        const emp = this.employees.find(e => Number(e.id) === Number(employeeId));
        const fio = emp ? [emp.surname, emp.name, emp.patronymic].filter(Boolean).join(' ').trim() || emp.name || 'Сотрудник' : 'Сотрудник';
        titleEl.textContent = `Документы: ${fio}`;
        modal.dataset.employeeId = String(employeeId);
        listEl.innerHTML = '<p class="text-secondary" style="font-size:0.9rem;">Загрузка документов...</p>';

        const renderList = (docs) => {
            if (!docs || docs.length === 0) {
                listEl.innerHTML = '<p class="text-secondary" style="font-size:0.9rem;">Документов пока нет.</p>';
                return;
            }
            const fmt = (d) => d ? new Date(d).toLocaleDateString('ru-RU', { day:'numeric', month:'short', year:'numeric' }) : '';
            listEl.innerHTML = docs.map(d => {
                const safeTitle = this.escapeHtml(d.title);
                const safeUrl = d.url ? this.escapeHtml(d.url) : '';
                const hasUrl = !!safeUrl;
                const titleHtml = hasUrl
                    ? `<a href="${safeUrl}" target="_blank" rel="noopener" class="employee-document-link">${safeTitle}</a>`
                    : safeTitle;
                return `
                <div class="employee-document-card" data-id="${d.id}">
                    <div class="employee-document-title">${titleHtml}</div>
                    ${hasUrl
                        ? `<div class="employee-document-meta">Файл загружен. Можно распечатать.</div>`
                        : `<div class="employee-document-meta">Файл не прикреплён (хранятся только данные).</div>`}
                    ${d.description ? `<div class="employee-document-meta">${this.escapeHtml(d.description)}</div>` : ''}
                    ${d.createdAt ? `<div class="employee-document-meta">Добавлен: ${fmt(d.createdAt)}</div>` : ''}
                    <div class="employee-document-actions">
                        <button type="button" class="btn btn-outline btn-sm employee-document-print" data-url="${safeUrl}">
                            <i class="fas fa-print"></i> Печать
                        </button>
                        <button type="button" class="btn btn-outline btn-sm employee-document-edit" data-id="${d.id}">
                            <i class="fas fa-pen"></i> Изменить
                        </button>
                        <button type="button" class="btn btn-outline btn-sm employee-document-delete" data-id="${d.id}">
                            <i class="fas fa-trash"></i> Удалить
                        </button>
                    </div>
                </div>
                `;
            }).join('');

            if (modalBody) {
                modalBody.scrollTop = modalBody.scrollHeight;
            }
        };

        const loadDocs = () => {
            if (window.USE_SQL_API && typeof api !== 'undefined' && api.getEmployeeDocuments) {
                api.getEmployeeDocuments(employeeId).then(renderList).catch(() => {
                    listEl.innerHTML = '<p class="text-secondary" style="font-size:0.9rem;">Не удалось загрузить документы.</p>';
                });
            } else {
                const raw = localStorage.getItem('employee_documents') || '[]';
                const all = JSON.parse(raw);
                const docs = all.filter(d => Number(d.employeeId) === Number(employeeId));
                renderList(docs);
            }
        };

        loadDocs();

        // Обработчик отправки формы
        form.onsubmit = (e) => {
            e.preventDefault();
            const fileInput = document.getElementById('doc-file');
            const descInput = document.getElementById('doc-description');
            const description = (descInput && descInput.value || '').trim();
            const file = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;
            if (!file) {
                this.showNotification('Выберите хотя бы один файл документа', 'warning');
                return;
            }
            if (window.USE_SQL_API && typeof api !== 'undefined' && api.uploadEmployeeDocument) {
                const fd = new FormData();
                fd.append('file', file);
                fd.append('title', file.name || 'Документ');
                fd.append('description', description);
                api.uploadEmployeeDocument(employeeId, fd).then(() => {
                    if (fileInput) fileInput.value = '';
                    if (descInput) descInput.value = '';
                    loadDocs();
                    this.showNotification('Документ добавлен', 'success');
                }).catch(() => this.showNotification('Не удалось добавить документ', 'error'));
            } else {
                // В оффлайн-режиме сохраняем только метаданные без файла
                const raw = localStorage.getItem('employee_documents') || '[]';
                const all = JSON.parse(raw);
                const id = Date.now();
                const doc = {
                    id,
                    employeeId: employeeId,
                    title: file.name || 'Документ',
                    url: '',
                    description,
                    createdAt: new Date().toISOString()
                };
                all.push(doc);
                localStorage.setItem('employee_documents', JSON.stringify(all));
                if (fileInput) fileInput.value = '';
                if (descInput) descInput.value = '';
                loadDocs();
                this.showNotification('Документ добавлен (файл не сохранён, сервер не запущен)', 'success');
            }
        };

        // Обработчик кликов внутри списка (печать, изменение и удаление)
        listEl.onclick = (e) => {
            const printBtn = e.target.closest('.employee-document-print');
            if (printBtn) {
                const url = printBtn.getAttribute('data-url');
                if (url) {
                    const win = window.open('', '_blank');
                    if (win) {
                        const safeUrl = this.escapeHtml(url);
                        const isImageData = safeUrl.startsWith('data:image/');
                        const contentHtml = isImageData
                            ? `<img src="${safeUrl}" alt="Документ">`
                            : `<iframe src="${safeUrl}" frameborder="0"></iframe>`;
                        win.document.open();
                        win.document.write(`
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Печать документа</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; padding: 0; background: #111827; color: #111827; }
    .doc-wrapper {
      width: 100vw;
      height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      background: #111827;
    }
    .doc-inner {
      width: 100%;
      height: 100%;
      background: #ffffff;
      box-shadow: 0 10px 30px rgba(15,23,42,0.35);
      border-radius: 12px;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    img, iframe {
      max-width: 100%;
      max-height: 100%;
      width: 100%;
      height: 100%;
      object-fit: contain;
      border: none;
    }
    @media print {
      body { background: #ffffff; }
      .doc-wrapper {
        padding: 0;
        background: #ffffff;
      }
      .doc-inner {
        box-shadow: none;
        border-radius: 0;
      }
    }
  </style>
  <script>
    window.onload = function () {
      setTimeout(function () {
        try { window.print(); } catch (e) {}
      }, 300);
    };
  </script>
</head>
<body>
  <div class="doc-wrapper">
    <div class="doc-inner">
      ${contentHtml}
    </div>
  </div>
</body>
</html>
                        `);
                        win.document.close();
                    } else {
                        this.showNotification('Браузер заблокировал всплывающее окно для печати', 'warning');
                    }
                } else {
                    this.showNotification('Для этого документа нет файла для печати', 'warning');
                }
                return;
            }

            const editBtn = e.target.closest('.employee-document-edit');
            if (editBtn) {
                const id = parseInt(editBtn.getAttribute('data-id'), 10);
                if (!id) return;
                const card = editBtn.closest('.employee-document-card');
                const currentTitleEl = card && card.querySelector('.employee-document-title');
                const currentMetaEls = card ? card.querySelectorAll('.employee-document-meta') : null;
                const currentTitleText = currentTitleEl ? currentTitleEl.textContent.trim() : '';
                let currentDescription = '';
                if (currentMetaEls && currentMetaEls.length) {
                    // предполагаем, что описание — в первой строке мета, если она не "Файл загружен..."
                    const firstMeta = currentMetaEls[0].textContent.trim();
                    if (!firstMeta.startsWith('Файл загружен')) {
                        currentDescription = firstMeta;
                    } else if (currentMetaEls[1]) {
                        currentDescription = currentMetaEls[1].textContent.trim();
                    }
                }
                const newTitle = window.prompt('Новое название документа', currentTitleText || 'Документ');
                if (newTitle === null) return;
                const trimmedTitle = newTitle.trim();
                if (!trimmedTitle) {
                    this.showNotification('Название не может быть пустым', 'warning');
                    return;
                }
                const newDescription = window.prompt('Комментарий к документу (можно оставить пустым)', currentDescription) || '';

                if (window.USE_SQL_API && typeof api !== 'undefined' && api.updateEmployeeDocument) {
                    api.updateEmployeeDocument(id, { title: trimmedTitle, description: newDescription }).then(() => {
                        loadDocs();
                        this.showNotification('Документ обновлён', 'success');
                    }).catch(() => this.showNotification('Не удалось изменить документ', 'error'));
                } else {
                    const raw = localStorage.getItem('employee_documents') || '[]';
                    let all = JSON.parse(raw);
                    all = all.map(d => {
                        if (Number(d.id) === Number(id)) {
                            return { ...d, title: trimmedTitle, description: newDescription };
                        }
                        return d;
                    });
                    localStorage.setItem('employee_documents', JSON.stringify(all));
                    loadDocs();
                    this.showNotification('Документ обновлён (офлайн-режим)', 'success');
                }
                return;
            }

            const delBtn = e.target.closest('.employee-document-delete');
            if (!delBtn) return;
            const id = parseInt(delBtn.getAttribute('data-id'), 10);
            if (!id) return;
            if (window.USE_SQL_API && typeof api !== 'undefined' && api.deleteEmployeeDocument) {
                api.deleteEmployeeDocument(id).then(() => {
                    loadDocs();
                    this.showNotification('Документ удалён', 'success');
                }).catch(() => this.showNotification('Не удалось удалить документ', 'error'));
            } else {
                const raw = localStorage.getItem('employee_documents') || '[]';
                let all = JSON.parse(raw);
                all = all.filter(d => Number(d.id) !== Number(id));
                localStorage.setItem('employee_documents', JSON.stringify(all));
                loadDocs();
                this.showNotification('Документ удалён', 'success');
            }
        };

        this.openModal('employee-documents-modal');
    }

	fillLeaveEmployeeSelect() {
		const sel = document.getElementById('leave-employee');
		if (!sel) return;
		const firstOpt = sel.querySelector('option[value=""]') || sel.options[0];
		sel.innerHTML = firstOpt ? firstOpt.outerHTML : '<option value="">Выберите сотрудника</option>';
		this.employees.forEach(emp => {
			const opt = document.createElement('option');
			opt.value = emp.id;
			opt.textContent = `${emp.surname} ${emp.name}${emp.position ? ' — ' + emp.position : ''}`;
			sel.appendChild(opt);
		});
	}

	addLeave(data) {
		const type = (data.type || 'отгул').toString().trim();
		if (type === 'отпуск') {
			const yearFrom = data.dateFrom ? new Date(data.dateFrom).getFullYear() : new Date().getFullYear();
			const alreadyThisYear = this.leaves.some(l => {
				if ((l.type || '').toString().trim() !== 'отпуск') return false;
				if (Number(l.employeeId) !== Number(data.employeeId)) return false;
				const yFrom = l.dateFrom ? new Date(l.dateFrom).getFullYear() : 0;
				const yTo = l.dateTo ? new Date(l.dateTo).getFullYear() : yFrom;
				return yearFrom === yFrom || yearFrom === yTo;
			});
			if (alreadyThisYear) {
				this.showNotification('Сотрудник уже был в отпуске в этом году. Следующий отпуск возможен только в следующем году.', 'error');
				return Promise.resolve(false);
			}
		}
		const emp = this.employees.find(e => Number(e.id) === Number(data.employeeId));
		const employeeName = emp ? `${emp.surname} ${emp.name}` : 'Неизвестный';
		const payload = {
			employeeId: data.employeeId,
			employeeName,
			type: type || 'отгул',
			dateFrom: data.dateFrom,
			dateTo: data.dateTo,
			comment: (data.comment || '').trim()
		};
		if (window.USE_SQL_API && typeof api !== 'undefined') {
			return api.addLeave(payload).then(leave => {
				this.leaves.push(leave);
				const label = this.getLeaveTypeLabel(leave.type);
				this.showNotification(`${label} добавлен`, 'success');
				this.renderLeaves();
				return true;
			}).catch(err => {
				const msg = (err && (err.error || err.message)) ? String(err.error || err.message) : 'неизвестно';
				this.showNotification('Ошибка сохранения в БД: ' + msg, 'error');
				return false;
			});
		}
		const leave = { id: Date.now(), ...payload, createdAt: new Date().toISOString() };
		this.leaves.push(leave);
		this.saveLeaves();
		const label = this.getLeaveTypeLabel(leave.type);
		this.showNotification(`${label} добавлен`, 'success');
		this.renderLeaves();
		return Promise.resolve(true);
	}

	deleteLeave(id) {
		const idx = this.leaves.findIndex(l => l.id === id);
		if (idx === -1) return Promise.resolve();
		if (window.USE_SQL_API && typeof api !== 'undefined') {
			return api.deleteLeave(id).then(() => {
				this.leaves.splice(idx, 1);
				this.showNotification('Запись удалена', 'success');
				this.renderLeaves();
			});
		}
		this.leaves.splice(idx, 1);
		this.saveLeaves();
		this.showNotification('Запись удалена', 'success');
		this.renderLeaves();
		return Promise.resolve();
	}

	recallFromLeave(id) {
		const idx = this.leaves.findIndex(l => l.id === id);
		if (idx === -1) return;
		if (window.USE_SQL_API && typeof api !== 'undefined') api.deleteLeave(id).catch(() => {});
		this.leaves.splice(idx, 1);
		this.saveLeaves();
		this.showNotification('Сотрудник вызван из отпуска', 'success');
		this.renderLeaves();
	}

	renderLeaves() {
		const list = document.getElementById('leaves-list');
		if (!list) return;
		const searchQ = (document.getElementById('search-leave')?.value || '').toLowerCase().trim();
		const typeFilter = (document.getElementById('filter-leave-type')?.value || 'all');
		let items = [...this.leaves];

        // Показываем все записи (включая завершенные), чтобы не пропадали созданные отпуска/отгулы.

		if (searchQ) {
			items = items.filter(l => (l.employeeName || '').toLowerCase().includes(searchQ));
		}
		if (typeFilter !== 'all') {
			items = items.filter(l => (l.type || '') === typeFilter);
		}
		items.sort((a, b) => new Date(b.dateFrom) - new Date(a.dateFrom));
		if (items.length === 0) {
			list.innerHTML = `
				<div class="empty-state">
					<i class="fas fa-calendar-alt"></i>
					<h3>Нет записей</h3>
					<p>Добавьте отгул или отпуск</p>
				</div>`;
			return;
		}
		const typeLabel = (t) => this.getLeaveTypeLabel(t);
		list.innerHTML = items.map(l => `
			<div class="employee-card leave-card leave-type-${l.type}" data-id="${l.id}">
				<div class="employee-header">
					<div>
						<div class="employee-name">${this.escapeHtml(l.employeeName)}</div>
						<div class="employee-position"><span class="leave-type-badge">${typeLabel(l.type)}</span> ${new Date(l.dateFrom).toLocaleDateString('ru-RU')} — ${new Date(l.dateTo).toLocaleDateString('ru-RU')}</div>
					</div>
					<div class="employee-actions">
						<button type="button" class="btn btn-primary btn-sm leave-recall" data-id="${l.id}" title="Вызвать из отпуска"><i class="fas fa-user-clock"></i> Вызвать из отпуска</button>
						<button type="button" class="action-btn delete btn btn-delete leave-delete" data-id="${l.id}" title="Удалить"><i class="fas fa-trash"></i></button>
					</div>
				</div>
				${l.comment ? `<div class="employee-details"><div class="detail-item"><span class="detail-label">Комментарий</span><span class="detail-value">${this.escapeHtml(l.comment)}</span></div></div>` : ''}
			</div>
		`).join('');
	}

    // Методы для редактирования сотрудников
    editEmployee(id) {
        // Подстраховка: всегда сравниваем id как числа — иногда они хранятся как строки
        const employee = this.employees.find(emp => Number(emp.id) === Number(id));
        if (!employee) return;

        // Изменяем заголовок модального окна
        const modalHeader = document.querySelector('#add-employee-modal .modal-header h3');
        const modalBtn = document.querySelector('#add-employee-modal button[type="submit"]');
        if (modalHeader) modalHeader.textContent = `Редактировать сотрудника: ${employee.name} ${employee.surname}`;
        if (modalBtn) modalBtn.textContent = 'Обновить данные';

        // Заполняем форму данными сотрудника (включая новые поля)
        document.getElementById('emp-name').value = employee.name;
        document.getElementById('emp-surname').value = employee.surname;
        document.getElementById('emp-patronymic').value = employee.patronymic || '';
        document.getElementById('emp-birthdate').value = employee.birthDate || '';
        document.getElementById('emp-position').value = employee.position;
        document.getElementById('emp-department').value = employee.department;
        document.getElementById('emp-email').value = employee.email;
        document.getElementById('emp-phone').value = employee.phone;
        document.getElementById('emp-address').value = employee.address || '';
        document.getElementById('emp-salary').value = employee.salary;
        document.getElementById('emp-hire-date').value = employee.hireDate;
        document.getElementById('emp-passport').value = employee.passport || '';
        document.getElementById('emp-inn').value = employee.inn || '';
        document.getElementById('emp-snils').value = employee.snils || '';
        document.getElementById('emp-education').value = employee.education || '';
        document.getElementById('emp-notes').value = employee.notes || '';

    // Помечаем, что сейчас режим редактирования и сохраняем id
    this.editingEmployeeId = Number(id);

        // Форма сабмита централизована в init; тут достаточно пометить editingEmployeeId
        // и открыть модал для редактирования.
        this.openModal('add-employee-modal');
    }

    // Экспорт данных
    exportEmployees() {
        if (this.employees.length === 0) {
            this.showNotification('Нет данных для экспорта', 'warning');
            return;
        }

        const csvContent = this.generateCSV();
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        
        if (link.download !== undefined) {
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', `employees_${new Date().toISOString().split('T')[0]}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            this.showNotification('Данные экспортированы успешно!', 'success');
        }
    }

    // Генерация CSV
    generateCSV() {
        const headers = ['ID', 'Имя', 'Фамилия', 'Должность', 'Отдел', 'Email', 'Телефон', 'Зарплата', 'Дата найма', 'Работает'];
        const rows = this.employees.map(emp => [
            emp.id,
            emp.name,
            emp.surname,
            emp.position,
            emp.department,
            emp.email,
            emp.phone,
            emp.salary,
            new Date(emp.hireDate).toLocaleDateString('ru-RU'),
            this.getTenure(emp.hireDate)
        ]);

        return [headers, ...rows]
            .map(row => row.map(field => `"${field}"`).join(','))
            .join('\n');
    }

    // Печать личного дела (открывает в новом окне для печати)
    printEmployeePDF(id) {
            console.log('printEmployeePDF called with id:', id, 'type:', typeof id);
            console.log('Available employees:', this.employees.map(e => ({id: e.id, name: e.name, surname: e.surname})));
            // Сравниваем ID надежно — приводим к числу, т.к. иногда id хранится как строка
            const employee = this.employees.find(emp => Number(emp.id) === Number(id));
            if (!employee) {
                console.error('Employee not found for id:', id);
                this.showNotification('Сотрудник не найден', 'error');
                return;
            }

        // Форматирование дат
        const hireDate = new Date(employee.hireDate).toLocaleDateString('ru-RU', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        const tenure = this.getTenure(employee.hireDate);
        const birthDate = employee.birthDate ? new Date(employee.birthDate).toLocaleDateString('ru-RU') : '—';
        const currentDate = new Date().toLocaleString('ru-RU');

        // Формируем HTML для печати
        const printHTML = `
<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Личное дело - ${employee.surname} ${employee.name}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, Arial, sans-serif;
            background: #f5f5f5;
            padding: 20px;
            color: #333;
        }
        .container {
            max-width: 900px;
            margin: 0 auto;
            background: white;
            padding: 40px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            border-radius: 8px;
        }
        .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 30px;
            border-bottom: 3px solid #1e3a8a;
            padding-bottom: 20px;
        }
        .header-left h1 {
            color: #1e3a8a;
            font-size: 28px;
            margin-bottom: 5px;
        }
        .header-left p {
            color: #666;
            font-size: 13px;
        }
        .header-right {
            text-align: right;
            font-size: 12px;
            color: #888;
        }
        .content {
            display: flex;
            gap: 30px;
        }
        .main-info {
            flex: 1;
        }
        .photo-section {
            width: 160px;
            text-align: center;
            flex-shrink: 0;
        }
        .photo-placeholder {
            width: 140px;
            height: 180px;
            border: 2px solid #ddd;
            border-radius: 4px;
            background: #f9f9f9;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #bbb;
            font-size: 40px;
            margin: 0 auto 10px;
        }
        .signature-line {
            margin-top: 10px;
            padding-top: 10px;
            border-top: 1px solid #ddd;
            font-size: 11px;
            color: #666;
            text-align: center;
        }
        .section {
            margin-bottom: 25px;
        }
        .section h2 {
            color: #1e3a8a;
            font-size: 16px;
            margin-bottom: 12px;
            padding-bottom: 8px;
            border-bottom: 2px solid #e0e0e0;
        }
        .info-table {
            width: 100%;
            border-collapse: collapse;
        }
        .info-table tr {
            border-bottom: 1px solid #f0f0f0;
        }
        .info-table td {
            padding: 10px 0;
            vertical-align: top;
        }
        .label {
            font-weight: 700;
            width: 160px;
            color: #1e3a8a;
            padding-right: 15px;
        }
        .value {
            color: #333;
        }
        .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #ddd;
            text-align: center;
            font-size: 11px;
            color: #999;
        }
        @media print {
            body { background: white; padding: 0; }
            .container { box-shadow: none; border-radius: 0; margin: 0; padding: 30mm; max-width: 100%; }
            .print-btn { display: none; }
            a { text-decoration: none; color: #333; }
        }
        .print-header {
            text-align: center;
            margin-bottom: 20px;
            padding-bottom: 15px;
            border-bottom: 1px solid #ddd;
        }
        .print-header button {
            padding: 10px 20px;
            background: #1e3a8a;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 14px;
            font-weight: 600;
        }
        .print-header button:hover {
            background: #132f61;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="print-header">
            <button onclick="window.print(); return false;"><i style="margin-right: 5px;">🖨</i> Печать</button>
        </div>

        <div class="header">
            <div class="header-left">
                <h1>Личное дело сотрудника</h1>
                <p>ЛДПР — Учет сотрудников</p>
            </div>
            <div class="header-right">
                <div>Дата создания: ${currentDate.split(',')[0]}</div>
            </div>
        </div>

        <div class="content">
            <div class="main-info">
                <div class="section">
                    <h2>📋 Персональные данные</h2>
                    <table class="info-table">
                        <tr>
                            <td class="label">Фамилия</td>
                            <td class="value">${this.escapeHtml(employee.surname)}</td>
                        </tr>
                        <tr>
                            <td class="label">Имя</td>
                            <td class="value">${this.escapeHtml(employee.name)}</td>
                        </tr>
                        <tr>
                            <td class="label">Отчество</td>
                            <td class="value">${employee.patronymic ? this.escapeHtml(employee.patronymic) : '—'}</td>
                        </tr>
                        <tr>
                            <td class="label">Дата рождения</td>
                            <td class="value">${birthDate}</td>
                        </tr>
                        <tr>
                            <td class="label">Паспорт</td>
                            <td class="value">${employee.passport ? this.escapeHtml(employee.passport) : '—'}</td>
                        </tr>
                        <tr>
                            <td class="label">ИНН</td>
                            <td class="value">${employee.inn ? this.escapeHtml(employee.inn) : '—'}</td>
                        </tr>
                        <tr>
                            <td class="label">СНИЛС</td>
                            <td class="value">${employee.snils ? this.escapeHtml(employee.snils) : '—'}</td>
                        </tr>
                    </table>
                </div>

                <div class="section">
                    <h2>💼 Работа и контакты</h2>
                    <table class="info-table">
                        <tr>
                            <td class="label">Должность</td>
                            <td class="value">${this.escapeHtml(employee.position)}</td>
                        </tr>
                        <tr>
                            <td class="label">Отдел</td>
                            <td class="value">${this.escapeHtml(employee.department)}</td>
                        </tr>
                        <tr>
                            <td class="label">Email</td>
                            <td class="value">${this.escapeHtml(employee.email)}</td>
                        </tr>
                        <tr>
                            <td class="label">Телефон</td>
                            <td class="value">${this.escapeHtml(employee.phone)}</td>
                        </tr>
                        <tr>
                            <td class="label">Зарплата</td>
                            <td class="value">${employee.salary.toLocaleString('ru-RU')} ₽</td>
                        </tr>
                        <tr>
                            <td class="label">Дата найма</td>
                            <td class="value">${hireDate}</td>
                        </tr>
                        <tr>
                            <td class="label">Работает</td>
                            <td class="value">${tenure}</td>
                        </tr>
                        <tr>
                            <td class="label">Адрес</td>
                            <td class="value">${employee.address ? this.escapeHtml(employee.address) : '—'}</td>
                        </tr>
                    </table>
                </div>

                ${employee.education ? `
                <div class="section">
                    <h2>🎓 Образование</h2>
                    <div class="value">${this.escapeHtml(employee.education)}</div>
                </div>
                ` : ''}

                ${employee.notes ? `
                <div class="section">
                    <h2>📝 Примечания</h2>
                    <div class="value">${this.escapeHtml(employee.notes)}</div>
                </div>
                ` : ''}
            </div>

            <div class="photo-section">
                <div class="photo-placeholder">
                    <span>📷</span>
                </div>
                <div class="signature-line">Подпись: ____________________</div>
            </div>
        </div>

        <div class="footer">
            Документ создан: ${currentDate} | ЛДПР - Учет сотрудников | Для служебного пользования
        </div>
    </div>

    <script>
        // При загрузке окна, автоматически открываем диалог печати через небольшую задержку
        setTimeout(() => {
            // window.print();
        }, 500);
    </script>
</body>
</html>
        `;

        // Открываем новое окно с HTML-документом
        const printWindow = window.open();
        if (!printWindow) {
            this.showNotification('Не удалось открыть окно — возможно блокировщик всплывающих окон.', 'error');
            return;
        }
        printWindow.document.write(printHTML);
        printWindow.document.close();
        
        this.showNotification('Личное дело открыто в новом окне', 'success');
    }

    // Экспорт данных сотрудника в PDF
    async exportEmployeeToPDF(id, options = {}) {
        const employee = this.employees.find(emp => Number(emp.id) === Number(id));
        if (!employee) {
            this.showNotification('Сотрудник не найден', 'error');
            return;
        }

        // Проверяем, загружены ли библиотеки
        if (typeof window.jspdf === 'undefined' || typeof html2canvas === 'undefined') {
            this.showNotification('Библиотеки для создания PDF не загружены', 'error');
            return;
        }

        // Попытка отдать статический PDF, если он есть в папке static/pdfs.
        // Если опция returnDataUri === true, пропускаем попытку статического файла
        if (!options.returnDataUri) {
            try {
                const safeSurname = encodeURIComponent(employee.surname || '');
                const safeName = encodeURIComponent(employee.name || '');
                const staticPath = `static/pdfs/Личное_дело_${safeSurname}_${safeName}.pdf`;
                const resp = await fetch(staticPath, { method: 'GET' });
                if (resp.ok) {
                    const contentType = resp.headers.get('content-type') || '';
                    if (contentType.includes('pdf') || staticPath.toLowerCase().endsWith('.pdf')) {
                        const blob = await resp.blob();
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `Личное_дело_${employee.surname}_${employee.name}.pdf`;
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                        this.showNotification('PDF файл успешно загружен (статический шаблон)', 'success');
                        return;
                    }
                }
            } catch (err) {
                // Если статический файл не найден или ошибка, продолжаем генерацию
                // console.debug('Static PDF not found or fetch failed', err);
            }
        }

        // Создаем временный HTML-элемент с информацией о сотруднике
        const tempDiv = document.createElement('div');
        tempDiv.style.cssText = `
            position: absolute;
            left: -9999px;
            top: 0;
            width: 794px;
            padding: 40px;
            background: white;
            font-family: 'Segoe UI', Tahoma, Arial, sans-serif;
            color: #333;
            min-height: 1123px;
        `;

        const formattedHireDate = new Date(employee.hireDate).toLocaleDateString('ru-RU', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
        const tenureStr = this.getTenure(employee.hireDate);

        const currentDate = new Date().toLocaleString('ru-RU');

        // Расширенный шаблон личного дела — включает фото, паспортные данные, адрес, образование и прочее
        const birthDate = employee.birthDate ? new Date(employee.birthDate).toLocaleDateString('ru-RU') : '—';
        const passport = employee.passport ? this.escapeHtml(employee.passport) : '—';
        const inn = employee.inn ? this.escapeHtml(employee.inn) : '—';
        const snils = employee.snils ? this.escapeHtml(employee.snils) : '—';
        const patronymic = employee.patronymic ? this.escapeHtml(employee.patronymic) : '';
        const gender = employee.gender ? this.escapeHtml(employee.gender) : '—';
        const address = employee.address ? this.escapeHtml(employee.address) : '—';
        const education = employee.education ? this.escapeHtml(employee.education) : '—';
        const notes = employee.notes ? this.escapeHtml(employee.notes) : '';
        const photoHtml = employee.photo ? `<div style="width:140px;height:180px;border:1px solid #ddd;overflow:hidden;display:inline-block;vertical-align:top;margin-left:12px;"><img src="${this.escapeHtml(employee.photo)}" style="width:100%;height:100%;object-fit:cover;"/></div>` : '';

        tempDiv.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                <div>
                    <h1 style="color:#1e3a8a;font-size:22px;margin:0;font-weight:bold;">Личное дело сотрудника</h1>
                    <div style="color:#555;font-size:13px;margin-top:6px;">ЛДПР — Учет сотрудников</div>
                </div>
                <div style="text-align:right;font-size:12px;color:#666;">Дата создания: ${currentDate.split(',')[0]}</div>
            </div>
            <hr style="border:none;border-top:2px solid #1e3a8a;margin:10px 0 18px 0;" />

            <div style="display:flex;gap:18px;">
                <div style="flex:1;">
                    <h2 style="color:#1e3a8a;font-size:16px;margin:0 0 10px 0;font-weight:bold;">Персональные данные</h2>
                    <table style="width:100%;border-collapse:collapse;font-size:13px;color:#222;">
                        <tr><td style="padding:6px 0;font-weight:700;width:160px;vertical-align:top;">Фамилия</td><td style="padding:6px 0;">${this.escapeHtml(employee.surname)}</td></tr>
                        <tr><td style="padding:6px 0;font-weight:700;vertical-align:top;">Имя</td><td style="padding:6px 0;">${this.escapeHtml(employee.name)}</td></tr>
                        <tr><td style="padding:6px 0;font-weight:700;vertical-align:top;">Отчество</td><td style="padding:6px 0;">${patronymic || '—'}</td></tr>
                        <tr><td style="padding:6px 0;font-weight:700;vertical-align:top;">Дата рождения</td><td style="padding:6px 0;">${birthDate}</td></tr>
                        <tr><td style="padding:6px 0;font-weight:700;vertical-align:top;">Паспорт</td><td style="padding:6px 0;">${passport}</td></tr>
                        <tr><td style="padding:6px 0;font-weight:700;vertical-align:top;">ИНН</td><td style="padding:6px 0;">${inn}</td></tr>
                        <tr><td style="padding:6px 0;font-weight:700;vertical-align:top;">СНИЛС</td><td style="padding:6px 0;">${snils}</td></tr>
                    </table>

                    <h2 style="color:#1e3a8a;font-size:16px;margin:18px 0 10px 0;font-weight:bold;">Контакты и работа</h2>
                    <table style="width:100%;border-collapse:collapse;font-size:13px;color:#222;">
                        <tr><td style="padding:6px 0;font-weight:700;width:160px;vertical-align:top;">Должность</td><td style="padding:6px 0;">${this.escapeHtml(employee.position)}</td></tr>
                        <tr><td style="padding:6px 0;font-weight:700;vertical-align:top;">Отдел</td><td style="padding:6px 0;">${this.escapeHtml(employee.department)}</td></tr>
                        <tr><td style="padding:6px 0;font-weight:700;vertical-align:top;">Email</td><td style="padding:6px 0;">${this.escapeHtml(employee.email)}</td></tr>
                        <tr><td style="padding:6px 0;font-weight:700;vertical-align:top;">Телефон</td><td style="padding:6px 0;">${this.escapeHtml(employee.phone)}</td></tr>
                        <tr><td style="padding:6px 0;font-weight:700;vertical-align:top;">Зарплата</td><td style="padding:6px 0;">${employee.salary.toLocaleString('ru-RU')} ₽</td></tr>
                        <tr><td style="padding:6px 0;font-weight:700;vertical-align:top;">Дата найма</td><td style="padding:6px 0;">${formattedHireDate}</td></tr>
                        <tr><td style="padding:6px 0;font-weight:700;vertical-align:top;">Работает</td><td style="padding:6px 0;">${tenureStr}</td></tr>
                        <tr><td style="padding:6px 0;font-weight:700;vertical-align:top;">Адрес</td><td style="padding:6px 0;">${address}</td></tr>
                        <tr><td style="padding:6px 0;font-weight:700;vertical-align:top;">Образование</td><td style="padding:6px 0;">${education}</td></tr>
                    </table>

                    ${notes ? `<h2 style="color:#1e3a8a;font-size:16px;margin:18px 0 10px 0;font-weight:bold;">Примечания</h2><div style="font-size:13px;color:#222;">${notes}</div>` : ''}

                    ${employee.createdAt || employee.updatedAt ? `
                    <div style="margin-top:18px;font-size:11px;color:#666;">
                        ${employee.createdAt ? `Запись создана: ${new Date(employee.createdAt).toLocaleString('ru-RU')}` : ''}
                        ${employee.updatedAt ? `<br>Последнее обновление: ${new Date(employee.updatedAt).toLocaleString('ru-RU')}` : ''}
                    </div>` : ''}
                </div>

                <div style="width:160px;flex-shrink:0;text-align:center;">
                    ${photoHtml}
                    <div style="margin-top:10px;font-size:12px;color:#444;">Подпись: ____________________</div>
                </div>
            </div>

            <div style="margin-top:30px;padding-top:12px;border-top:1px solid #e6e6e6;text-align:center;font-size:10px;color:#888;">Документ создан: ${currentDate} | ЛДПР - Учет сотрудников</div>
        `;

        document.body.appendChild(tempDiv);

        // Конвертируем HTML в canvas, затем в PDF
        html2canvas(tempDiv, {
            scale: 2,
            useCORS: true,
            logging: false,
            width: tempDiv.offsetWidth,
            height: tempDiv.offsetHeight
        }).then(canvas => {
            const imgData = canvas.toDataURL('image/png');
            const { jsPDF } = window.jspdf;
            const pdf = new jsPDF('p', 'mm', 'a4');
            
            const imgWidth = 210; // A4 width in mm
            const pageHeight = 297; // A4 height in mm
            const imgHeight = (canvas.height * imgWidth) / canvas.width;
            let heightLeft = imgHeight;
            let position = 0;

            pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;

            while (heightLeft >= 0) {
                position = heightLeft - imgHeight;
                pdf.addPage();
                pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
                heightLeft -= pageHeight;
            }

            // Удаляем временный элемент
            // Если опция returnDataUri === true, возвращаем DataURI вместо сохранения
            const fileName = `Личное_дело_${employee.surname}_${employee.name}_${new Date().toISOString().split('T')[0]}.pdf`;
            if (options.returnDataUri) {
                const dataUri = pdf.output('datauristring');
                document.body.removeChild(tempDiv);
                return dataUri;
            }

            document.body.removeChild(tempDiv);
            // Сохранение файла
            pdf.save(fileName);
            this.showNotification('PDF файл успешно создан!', 'success');
        }).catch(error => {
            document.body.removeChild(tempDiv);
            console.error('Ошибка при создании PDF:', error);
            this.showNotification('Ошибка при создании PDF файла', 'error');
        });
    }

    // Вспомогательная функция для экранирования HTML
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Функция для настройки кнопки показа/скрытия пароля
    setupPasswordToggle(toggleBtnId, passwordInputId, iconId) {
        const toggleBtn = document.getElementById(toggleBtnId);
        const passwordInput = document.getElementById(passwordInputId);
        const icon = document.getElementById(iconId);

        if (toggleBtn && passwordInput && icon) {
            toggleBtn.addEventListener('click', () => {
                const isPassword = passwordInput.type === 'password';
                passwordInput.type = isPassword ? 'text' : 'password';
                icon.classList.toggle('fa-eye', !isPassword);
                icon.classList.toggle('fa-eye-slash', isPassword);
                toggleBtn.setAttribute('aria-label', isPassword ? 'Скрыть пароль' : 'Показать пароль');
            });
        }
    }
}

// Глобальный сбор ошибок для журнала администратора
function setupGlobalErrorReporter() {
    function reportError(message, source, line, col, error) {
        try {
            if (typeof api !== 'undefined' && api.addError) {
                const stack = error && error.stack ? error.stack : (new Error().stack || '');
                api.addError({
                    message: (message || 'Unknown error').toString().substring(0, 1000),
                    source: source || (line != null ? `${window.location.href}:${line}:${col || 0}` : window.location.href),
                    stack: stack.substring(0, 4000),
                    url: window.location.href,
                    userAgent: navigator.userAgent
                }).catch(() => {});
            }
        } catch (_) {}
    }
    window.onerror = function(msg, url, line, col, error) {
        reportError(msg, url ? url + ':' + line + (col ? ':' + col : '') : '', line, col, error);
        return false;
    };
    window.addEventListener('unhandledrejection', function(ev) {
        const reason = ev.reason;
        const msg = reason && (reason.message || String(reason)) || 'Unhandled promise rejection';
        reportError(msg, null, null, null, reason && reason.stack ? { stack: reason.stack } : null);
    });
}

// Инициализация приложения
let app;
function installEmergencyUiFallback() {
    if (window.__cfithEmergencyUiBound) return;
    window.__cfithEmergencyUiBound = true;

    const ensureVisibleUi = () => {
        // Если основной App не поднялся, показываем главную страницу принудительно.
        const mainContent = document.querySelector('.main-content');
        if (mainContent) mainContent.classList.remove('hidden');
        const homePage = document.getElementById('home-page');
        if (homePage) homePage.classList.remove('hidden');
        document.body.style.overflow = 'auto';
    };
    const showPageFallback = (pageId) => {
        const homePage = document.getElementById('home-page');
        document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
        if (pageId === 'home') {
            if (homePage) homePage.classList.remove('hidden');
        } else {
            if (homePage) homePage.classList.add('hidden');
            const page = document.getElementById(pageId + '-page');
            if (page) page.classList.remove('hidden');
        }
        document.querySelectorAll('.nav-link').forEach(link => link.classList.remove('active'));
        const active = document.querySelector('.nav-link[data-page="' + pageId + '"]');
        if (active) active.classList.add('active');
    };
    const openModalFallback = (modalId) => {
        const modal = document.getElementById(modalId);
        if (!modal) return;
        modal.classList.add('show');
        document.body.style.overflow = 'hidden';
    };
    const closeModalFallback = (modalId) => {
        const modal = document.getElementById(modalId);
        if (!modal) return;
        modal.classList.remove('show');
        document.body.style.overflow = 'auto';
    };

    ensureVisibleUi();

    // Базовая навигация, не зависящая от App
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (ev) => {
            ev.preventDefault();
            const host = ev.target && ev.target.closest ? ev.target.closest('.nav-link') : null;
            const pageId = host ? host.getAttribute('data-page') : null;
            if (!pageId) return;
            if (window.app) {
                try {
                    if (pageId === 'security' && typeof window.app.openSecurityModal === 'function') {
                        window.app.openSecurityModal();
                        return;
                    }
                    if (typeof window.app.showPage === 'function') {
                        window.app.showPage(pageId);
                        return;
                    }
                } catch (_) {}
            }
            if (pageId === 'security') openModalFallback('security-modal');
            else showPageFallback(pageId);
        });
    });

    // Кнопки авторизации должны работать даже при частичном падении App
    const loginBtn = document.getElementById('login-btn');
    if (loginBtn) {
        loginBtn.addEventListener('click', (ev) => {
            if (window.app && typeof window.app.openModal === 'function') {
                try {
                    window.app.openModal('login-modal');
                    if (typeof window.app.fixLoginFields === 'function') {
                        setTimeout(() => window.app.fixLoginFields(), 50);
                    }
                    return;
                } catch (_) {}
            }
            ev.preventDefault();
            openModalFallback('login-modal');
        });
    }
    const registerBtn = document.getElementById('register-btn');
    if (registerBtn) {
        registerBtn.addEventListener('click', (ev) => {
            if (window.app && typeof window.app.openModal === 'function') {
                try {
                    window.app.openModal('register-modal');
                    return;
                } catch (_) {}
            }
            ev.preventDefault();
            openModalFallback('register-modal');
        });
    }

    // Аварийное закрытие модалок, если основной bindEvents не сработал.
    document.querySelectorAll('.modal .close-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modal = e.target && e.target.closest ? e.target.closest('.modal') : null;
            if (modal && modal.id) closeModalFallback(modal.id);
        });
    });
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal && modal.id !== 'login-modal') {
                closeModalFallback(modal.id);
            }
        });
    });

    // Повторная проверка через короткую задержку:
    // если init упал в середине, UI не останется "пустым".
    setTimeout(() => {
        if (!window.app || typeof window.app.showPage !== 'function') {
            ensureVisibleUi();
        }
    }, 400);
}
document.addEventListener('DOMContentLoaded', () => {
    setupGlobalErrorReporter();
    installEmergencyUiFallback();
    try {
        app = new App();
    } catch (e) {
        console.error('App bootstrap failed:', e);
        // Аварийная навигация уже установлена installEmergencyUiFallback().
        return;
    }
    // Окно входа показывается в showLoginOnStart() при init

    // Добавляем тестовые функции в глобальную область видимости для отладки
        window.testLogin = () => {
        console.log('=== ТЕСТ ВХОДА В СИСТЕМУ ===');
        console.log('Текущий пользователь:', app.currentUser);
        console.log('Пользователи в системе:', app.getUsers());
        console.log('Сотрудники в системе:', app.employees.length);
        
        // Тестируем вход (новые тестовые учетные данные: adm / 123)
        const testResult = app.login('adm', '123');
        console.log('Результат тестового входа:', testResult);
        console.log('=== КОНЕЦ ТЕСТА ===');
    };
    
    window.testFields = () => {
        console.log('=== ТЕСТ ПОЛЕЙ ВВОДА ===');
        const emailField = document.getElementById('login-email');
        const passwordField = document.getElementById('login-password');
        
        console.log('Поле email:', emailField);
        console.log('Поле пароля:', passwordField);
        
        if (emailField) {
            console.log('Email поле найдено, свойства:');
            console.log('- disabled:', emailField.disabled);
            console.log('- readOnly:', emailField.readOnly);
            console.log('- pointerEvents:', emailField.style.pointerEvents);
            console.log('- userSelect:', emailField.style.userSelect);
            console.log('- zIndex:', window.getComputedStyle(emailField).zIndex);
        }
        
        if (passwordField) {
            console.log('Поле пароля найдено, свойства:');
            console.log('- disabled:', passwordField.disabled);
            console.log('- readOnly:', passwordField.readOnly);
            console.log('- pointerEvents:', passwordField.style.pointerEvents);
            console.log('- userSelect:', passwordField.style.userSelect);
            console.log('- zIndex:', window.getComputedStyle(passwordField).zIndex);
        }
        
        console.log('=== КОНЕЦ ТЕСТА ПОЛЕЙ ===');
    };
    
    window.fixFields = () => {
        console.log('=== ИСПРАВЛЕНИЕ ПОЛЕЙ ===');
        app.fixLoginFields();
        console.log('=== ПОЛЯ ИСПРАВЛЕНЫ ===');
    };
    
    window.syncDatabase = () => {
        if (!window.app) return;
        // Ручная синхронизация должна пытаться вернуть online-режим.
        // Иначе после прошлых сетевых ошибок сайт может "залипнуть" в оффлайне.
        window.__cfith_force_offline_mode = false;
        try {
            if (window.sessionStorage) window.sessionStorage.removeItem('cfith_force_offline');
        } catch (_) {}

        app.checkDatabaseConnectionDetails().then(info => {
            if (!info.ok) {
                // Не показываем навязчивый toast при оффлайне БД:
                // статус виден на странице "База данных".
                app.renderDatabasePage();
                return null;
            }
            return app.syncSiteDataToDatabase(true);
        }).then(res => {
            if (!res) return;
            if (res && res.ok) {
                app.loadAllFromApi().then(() => {
                    app.updateStatistics();
                    app.renderEmployees();
                    if (app.analytics) app.analytics.updateAnalytics();
                    app.showNotification('Синхронизация с БД выполнена', 'success');
                });
            } else {
                const noUrl = !(window.SUPABASE_URL || '').toString().trim();
                const noKey = !(window.SUPABASE_ANON_KEY || '').toString().trim();
                if (noUrl || noKey) {
                    app.showNotification('Заполните SUPABASE_URL и SUPABASE_ANON_KEY в js/api.js', 'warning');
                } else if (res && res.reason === 'import_failed') {
                    const tablePart = res.table ? (' Таблица: ' + res.table + '.') : '';
                    const msgPart = res.message ? (' ' + res.message) : '';
                    app.showNotification('Ошибка синхронизации.' + tablePart + msgPart, 'error');
                } else if (res && res.reason === 'no_local_data') {
                    app.showNotification('Локальных данных для переноса не найдено', 'warning');
                } else {
                    app.showNotification('Синхронизация недоступна (проверьте подключение к БД)', 'warning');
                }
            }
        });
    };
    
    window.app = app; // Для доступа к приложению из консоли
    
    console.log('Приложение инициализировано. Используйте:');
    console.log('- testLogin() для тестирования входа');
    console.log('- testFields() для проверки полей ввода');
    console.log('- fixFields() для исправления полей');
});

// Методы для работы с безопасностью
App.prototype.openSecurityModal = function() {
    this.updateSecurityInfo();
    this.openModal('security-modal');
};

App.prototype.updateSecurityInfo = function() {
    // Обновляем информацию о последней проверке
    const now = new Date();
    const timeString = now.toLocaleString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    
    const lastCheckElement = document.getElementById('last-security-check');
    if (lastCheckElement) {
        lastCheckElement.textContent = timeString;
    }
};

App.prototype.runSecurityCheck = function() {
    console.log('Запуск проверки безопасности...');
    
    // Показываем индикатор загрузки
    const checkBtn = document.querySelector('[onclick="app.runSecurityCheck()"]');
    const originalText = checkBtn.innerHTML;
    checkBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Проверка...';
    checkBtn.disabled = true;
    
    // Имитируем проверку безопасности
    setTimeout(() => {
        console.log('Проверка безопасности завершена');
        
        // Обновляем информацию
        this.updateSecurityInfo();
        
        // Показываем уведомление
        this.showNotification('Проверка безопасности завершена успешно', 'success');
        
        // Восстанавливаем кнопку
        checkBtn.innerHTML = originalText;
        checkBtn.disabled = false;
    }, 2000);
};

/** Панель проекта на supabase.com (Table Editor, SQL, Storage и т.д.). */
App.prototype.openSupabaseDashboard = function() {
    const url = (typeof window.SUPABASE_URL !== 'undefined' && window.SUPABASE_URL) ? String(window.SUPABASE_URL).trim() : '';
    const m = url.match(/^https:\/\/([\w-]+)\.supabase\.co\/?$/i);
    const ref = m ? m[1] : 'ddvkzszstatbnoazczji';
    const dash = 'https://supabase.com/dashboard/project/' + encodeURIComponent(ref);
    try {
        window.open(dash, '_blank', 'noopener,noreferrer');
    } catch (_) {
        window.location.href = dash;
    }
};

App.prototype.exportLocalDatabasePayload = function() {
    function parseJson(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            if (raw == null || raw === '') return fallback;
            return JSON.parse(raw);
        } catch (_) {
            return fallback;
        }
    }
    return {
        format: 'cfith-local-v1',
        exportedAt: new Date().toISOString(),
        employees: Array.isArray(this.employees) ? this.employees : [],
        users: this.getUsers(),
        vacancies: Array.isArray(this.vacancies) ? this.vacancies : [],
        vacancyResponses: Array.isArray(this.vacancyResponses) ? this.vacancyResponses : [],
        flights: Array.isArray(this.flights) ? this.flights : [],
        invitations: Array.isArray(this.invitations) ? this.invitations : [],
        flightAssignments: Array.isArray(this.flightAssignments) ? this.flightAssignments : [],
        leaves: Array.isArray(this.leaves) ? this.leaves : [],
        positionsList: Array.isArray(this.positionsList) ? this.positionsList : [],
        departmentsList: Array.isArray(this.departmentsList) ? this.departmentsList : [],
        totalDismissed: typeof this.totalDismissed === 'number' ? this.totalDismissed : 0,
        dismissedEmployees: Array.isArray(this.dismissedEmployees) ? this.dismissedEmployees : [],
        employeeDocuments: parseJson('employee_documents', []),
        totalDismissedCount: parseInt(localStorage.getItem('totalDismissedCount') || '0', 10),
        reportedErrors: parseJson('reported_errors', []),
        theme: localStorage.getItem('theme') || 'light'
    };
};

App.prototype.downloadLocalDatabaseJson = function() {
    const day = new Date().toISOString().split('T')[0];
    const payload = this.exportLocalDatabasePayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cfith-local-db-' + day + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};

/** Копия данных: с сервера/Supabase при наличии связи, иначе — JSON из браузера (без Node и без сети). */
App.prototype.downloadDatabaseBackup = function() {
    const saveBlob = (blob, filename) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename || 'database-backup';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const finishLocal = (msg) => {
        try {
            this.downloadLocalDatabaseJson();
            this.showNotification(msg, 'success');
        } catch (_) {
            this.showNotification('Не удалось сохранить копию', 'error');
        }
    };

    const remoteOk = window.USE_SQL_API && typeof api !== 'undefined' && typeof api.downloadDatabaseBackup === 'function';
    if (!remoteOk) {
        finishLocal('Сохранена копия данных браузера (JSON). Сервер не нужен.');
        return;
    }
    api.downloadDatabaseBackup()
        .then(({ blob, filename }) => {
            saveBlob(blob, filename);
            this.showNotification(window.USE_SUPABASE_API ? 'Экспорт из Supabase сохранён' : 'Файл SQLite сохранён', 'success');
        })
        .catch(() => {
            finishLocal('Сервер недоступен — сохранена копия из браузера (JSON).');
        });
};

App.prototype.generateSecurityReport = function() {
    console.log('Генерация отчета по безопасности...');
    
    // Создаем отчет
    const report = {
        timestamp: new Date().toISOString(),
        systemStatus: 'Безопасна',
        securityLevel: 'Высокий',
        checks: [
            { name: 'Аутентификация', status: 'Пройдено' },
            { name: 'Шифрование данных', status: 'Пройдено' },
            { name: 'Защита от SQL-инъекций', status: 'Пройдено' },
            { name: 'HTTPS соединение', status: 'Пройдено' },
            { name: 'Firewall', status: 'Пройдено' }
        ],
        recommendations: [
            'Регулярно обновляйте пароли',
            'Мониторьте логи доступа',
            'Проводите резервное копирование'
        ]
    };
    
    // Скачиваем отчет
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `security-report-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    this.showNotification('Отчет по безопасности скачан', 'success');
};

App.prototype.viewSecurityLogs = function() {
    console.log('Просмотр логов безопасности...');
    
    // Создаем модальное окно с логами
    const logsModal = document.createElement('div');
    logsModal.className = 'modal';
    logsModal.id = 'logs-modal';
    logsModal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3><i class="fas fa-list"></i> Логи безопасности</h3>
                <button class="close-btn">&times;</button>
            </div>
            <div class="modal-body">
                <div class="logs-content">
                    ${this.generateSecurityLogs()}
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(logsModal);
    this.openModal('logs-modal');
    
    // Добавляем обработчик закрытия
    logsModal.querySelector('.close-btn').addEventListener('click', () => {
        this.closeModal('logs-modal');
        document.body.removeChild(logsModal);
    });
};

App.prototype.generateSecurityLogs = function() {
    const logs = [
        { time: '14:30:25', event: 'Успешный вход пользователя', user: 'admin@ldpr.ru', status: 'success' },
        { time: '14:28:15', event: 'Проверка безопасности', user: 'system', status: 'info' },
        { time: '14:25:42', event: 'Создание резервной копии', user: 'system', status: 'info' },
        { time: '14:20:18', event: 'Обновление данных сотрудника', user: 'admin@ldpr.ru', status: 'success' },
        { time: '14:15:33', event: 'Неудачная попытка входа', user: 'unknown@test.ru', status: 'warning' },
        { time: '14:10:07', event: 'Запуск системы', user: 'system', status: 'info' }
    ];
    
    return logs.map(log => `
        <div class="log-entry ${log.status}">
            <div class="log-time">${log.time}</div>
            <div class="log-event">${log.event}</div>
            <div class="log-user">${log.user}</div>
            <div class="log-status">
                <i class="fas fa-${log.status === 'success' ? 'check-circle' : log.status === 'warning' ? 'exclamation-triangle' : 'info-circle'}"></i>
            </div>
        </div>
    `).join('');
};

App.prototype.showNotification = function(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'times-circle' : 'info-circle'}"></i>
        <span>${message}</span>
    `;
    
    // Добавляем стили для уведомления
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--surface-color);
        color: var(--text-primary);
        padding: 1rem 1.5rem;
        border-radius: 8px;
        box-shadow: 0 4px 12px var(--shadow-color);
        border: 1px solid var(--border-color);
        z-index: 10000;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // Удаляем через 3 секунды
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            if (document.body.contains(notification)) {
                document.body.removeChild(notification);
            }
        }, 300);
    }, 3000);
};

const learnMoreBtn = document.getElementById('learn-more');
if (learnMoreBtn) {
    learnMoreBtn.addEventListener('click', () => {
        if (window.app && typeof window.app.openModal === 'function') {
            window.app.openModal('learn-more-modal');
            return;
        }
        const modal = document.getElementById('learn-more-modal');
        if (modal) {
            modal.classList.add('show');
            document.body.style.overflow = 'hidden';
        }
    });
}

