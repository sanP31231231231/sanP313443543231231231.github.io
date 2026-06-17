/**
 * Клиент данных: локальный Express+SQLite (/api/...) или Supabase.
 * Упрощенная настройка: URL и anon key задаются прямо в этом файле.
 */
(function (global) {
  const BASE = typeof global.API_BASE_URL !== 'undefined' ? global.API_BASE_URL : '';
  const SIMPLE_SUPABASE_URL = 'https://ddvkzszstatbnoazczji.supabase.co';
  const SIMPLE_SUPABASE_ANON_KEY = 'sb_publishable_y7SQPCAMEHq9UdqaskewDA_W8gUqABf'; // Вставьте сюда anon/public key из Supabase Settings -> API
  if (!global.SUPABASE_URL) global.SUPABASE_URL = SIMPLE_SUPABASE_URL;
  if (!global.SUPABASE_ANON_KEY) global.SUPABASE_ANON_KEY = SIMPLE_SUPABASE_ANON_KEY;
  try {
    if (global.sessionStorage && global.sessionStorage.getItem('cfith_force_offline') === '1') {
      global.__cfith_force_offline_mode = true;
      global.USE_SQL_API = false;
    }
  } catch (_) {}

  function request(method, path, body) {
    const opts = { method, headers: { 'Content-Type': 'application/json' } };
    if (body !== undefined) opts.body = JSON.stringify(body);
    return fetch(BASE + path, opts).then(r => {
      if (r.status === 204) return null;
      const j = r.json();
      if (!r.ok) return j.then(err => Promise.reject(err));
      return j;
    });
  }

  function buildFetchApi() {
    return {
      ping() {
        return fetch(BASE + '/api/ping').then(r => r.ok).catch(() => false);
      },

      getEmployees() { return request('GET', '/api/employees'); },
      addEmployee(data) { return request('POST', '/api/employees', data); },
      updateEmployee(id, data) { return request('PUT', '/api/employees/' + id, data); },
      deleteEmployee(id, data) { return request('DELETE', '/api/employees/' + id, data); },

      getUsers() { return request('GET', '/api/users'); },
      addUser(data) { return request('POST', '/api/users', data); },
      updateUser(id, data) { return request('PUT', '/api/users/' + id, data); },
      deleteUser(id) { return request('DELETE', '/api/users/' + id); },

      getReferences() { return request('GET', '/api/references'); },
      addPosition(name) { return request('POST', '/api/references/positions', { name }); },
      addDepartment(name) { return request('POST', '/api/references/departments', { name }); },
      removePosition(name) { return request('DELETE', '/api/references/positions/' + encodeURIComponent(name)); },
      removeDepartment(name) { return request('DELETE', '/api/references/departments/' + encodeURIComponent(name)); },

      getVacancies() { return request('GET', '/api/vacancies'); },
      addVacancy(data) { return request('POST', '/api/vacancies', data); },
      updateVacancy(id, data) { return request('PUT', '/api/vacancies/' + id, data); },
      deleteVacancy(id) { return request('DELETE', '/api/vacancies/' + id); },

      getVacancyResponses() { return request('GET', '/api/vacancy-responses'); },
      addVacancyResponse(data) { return request('POST', '/api/vacancy-responses', data); },
      updateVacancyResponse(id, data) { return request('PUT', '/api/vacancy-responses/' + id, data); },

      getFlights() { return request('GET', '/api/flights'); },
      addFlight(data) { return request('POST', '/api/flights', data); },
      deleteFlight(id) { return request('DELETE', '/api/flights/' + id); },

      getInvitations() { return request('GET', '/api/invitations'); },
      addInvitation(data) { return request('POST', '/api/invitations', data); },
      markInvitationRead(id) { return request('PUT', '/api/invitations/' + id + '/read'); },

      getFlightAssignments() { return request('GET', '/api/flight-assignments'); },
      addFlightAssignment(data) { return request('POST', '/api/flight-assignments', data); },
      deleteFlightAssignment(id) { return request('DELETE', '/api/flight-assignments/' + id); },

      getLeaves() { return request('GET', '/api/leaves'); },
      addLeave(data) { return request('POST', '/api/leaves', data); },
      deleteLeave(id) { return request('DELETE', '/api/leaves/' + id); },

      getEmployeeDocuments(employeeId) { return request('GET', '/api/employees/' + employeeId + '/documents'); },
      addEmployeeDocument(employeeId, data) { return request('POST', '/api/employees/' + employeeId + '/documents', data); },
      deleteEmployeeDocument(id) { return request('DELETE', '/api/documents/' + id); },
      updateEmployeeDocument(id, data) { return request('PATCH', '/api/documents/' + id, data); },
      uploadEmployeeDocument(employeeId, formData) {
        return fetch(BASE + '/api/employees/' + employeeId + '/documents/upload', {
          method: 'POST',
          body: formData
        }).then(r => {
          if (!r.ok) return r.json().then(err => Promise.reject(err));
          return r.json();
        });
      },

      getStats() { return request('GET', '/api/stats'); },
      saveStats(data) { return request('POST', '/api/stats', data); },

      getDismissed() { return request('GET', '/api/dismissed'); },

      getErrors(query) {
        const q = query && query.resolved !== undefined ? '?resolved=' + (query.resolved ? '1' : '0') : '';
        return request('GET', '/api/errors' + q);
      },
      addError(data) { return request('POST', '/api/errors', data); },
      resolveError(id, data) { return request('PATCH', '/api/errors/' + id, data); },
      deleteError(id) { return request('DELETE', '/api/errors/' + id); },

      downloadDatabaseBackup() {
        return fetch(BASE + '/api/backup/database').then(async r => {
          if (!r.ok) {
            let errText = 'Ошибка сервера';
            try {
              const j = await r.json();
              if (j && j.error) errText = j.error;
            } catch (_) {}
            throw new Error(errText);
          }
          const blob = await r.blob();
          const cd = r.headers.get('Content-Disposition');
          let filename = 'cfith-backup.db';
          const m = cd && cd.match(/filename="?([^";\n]+)"?/i);
          if (m) filename = m[1].trim();
          return { blob, filename };
        });
      }
    };
  }

  function getCreateClient() {
    const s = global.supabase;
    if (!s) return null;
    if (typeof s.createClient === 'function') return s.createClient.bind(s);
    if (s.default && typeof s.default.createClient === 'function') return s.default.createClient.bind(s.default);
    return null;
  }

  function isNetworkLikeError(err) {
    const msg = (err && (err.message || err.error || err.error_description || String(err)) || '')
      .toString()
      .toLowerCase();
    return (
      msg.includes('failed to fetch') ||
      msg.includes('networkerror') ||
      msg.includes('network request failed') ||
      msg.includes('err_connection_closed') ||
      msg.includes('connection closed') ||
      msg.includes('fetch failed') ||
      msg.includes('timeout')
    );
  }

  function fallbackForMethod(methodName) {
    if (methodName === 'ping') return false;
    if (methodName === 'getReferences') return { positions: [], departments: [] };
    if (methodName === 'getStats') return { totalDismissed: 0 };
    if (methodName === 'downloadDatabaseBackup') return Promise.reject(new Error('offline'));
    if (methodName.startsWith('get')) return [];
    return Promise.reject(new Error('offline'));
  }

  function wrapApiWithNetworkCircuitBreaker(apiObj) {
    if (!apiObj || typeof apiObj !== 'object') return apiObj;
    const wrapped = {};
    Object.keys(apiObj).forEach((k) => {
      const fn = apiObj[k];
      if (typeof fn !== 'function') {
        wrapped[k] = fn;
        return;
      }
      wrapped[k] = function () {
        const args = arguments;
        // После сетевого обрыва полностью гасим дальнейшие remote-вызовы,
        // чтобы не спамить консоль и не подвешивать UI.
        if (global.__cfith_force_offline_mode === true) {
          const fallback = fallbackForMethod(k);
          if (fallback && typeof fallback.then === 'function') return fallback;
          return Promise.resolve(fallback);
        }
        return Promise.resolve()
          .then(() => fn.apply(apiObj, args))
          .catch((err) => {
            if (isNetworkLikeError(err)) {
              // При сетевом обрыве быстро переключаем сайт в локальный режим,
              // чтобы прекратить лавину неуспешных запросов к Supabase.
              global.USE_SQL_API = false;
              global.__cfith_force_offline_mode = true;
              try {
                if (global.sessionStorage) global.sessionStorage.setItem('cfith_force_offline', '1');
              } catch (_) {}
              global.__cfith_last_network_error = {
                at: new Date().toISOString(),
                method: k,
                message: (err && (err.message || err.error || String(err))) || 'network error'
              };
              const fallback = fallbackForMethod(k);
              if (fallback && typeof fallback.then === 'function') return fallback;
              return Promise.resolve(fallback);
            }
            return Promise.reject(err);
          });
      };
    });
    return wrapped;
  }

  const url = (global.SUPABASE_URL || SIMPLE_SUPABASE_URL || '').toString().trim();
  const key = (global.SUPABASE_ANON_KEY || SIMPLE_SUPABASE_ANON_KEY || '').toString().trim();
  const createClient = getCreateClient();

  if (!global.__cfith_force_offline_mode && url && key && createClient && typeof global.buildCfithSupabaseApi === 'function') {
    global.__cfithSupabaseClient = createClient(url, key);
    global.api = wrapApiWithNetworkCircuitBreaker(global.buildCfithSupabaseApi(global.__cfithSupabaseClient));
    global.USE_SUPABASE_API = true;
  } else {
    global.api = buildFetchApi();
    global.USE_SUPABASE_API = false;
  }
})(typeof window !== 'undefined' ? window : this);
