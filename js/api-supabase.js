/**
 * Реализация window.api через Supabase PostgREST + Storage.
 * Подключается из api.js, если заданы SUPABASE_URL и SUPABASE_ANON_KEY.
 */
(function (global) {
  function isoNow() {
    return new Date().toISOString();
  }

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

  function employeePayload(d, id, withCreated) {
    const row = {
      id: id != null ? id : undefined,
      name: d.name || '',
      surname: d.surname || '',
      patronymic: d.patronymic || null,
      birth_date: d.birthDate && String(d.birthDate).trim() ? d.birthDate : null,
      position: d.position || '',
      department: d.department || '',
      email: d.email || '',
      phone: d.phone || '',
      address: d.address || null,
      salary: d.salary ?? 0,
      hire_date: d.hireDate && String(d.hireDate).trim() ? d.hireDate : null,
      education: d.education || null,
      notes: d.notes || null,
      updated_at: isoNow()
    };
    if (withCreated) row.created_at = isoNow();
    return row;
  }

  function normalizeIntId(value, fallback) {
    const n = Number(value);
    const min = 1;
    const max = 2147483647; // int4 range in PostgreSQL
    if (Number.isFinite(n) && n >= min && n <= max) return Math.floor(n);
    if (Number.isFinite(fallback) && fallback >= min && fallback <= max) return Math.floor(fallback);
    return null;
  }

  global.buildCfithSupabaseApi = function buildCfithSupabaseApi(sb) {
    const BUCKET = (global.SUPABASE_STORAGE_BUCKET || 'employee-documents').toString().trim();

    function throwIfErr(res) {
      if (res.error) {
        const msg = res.error.message || res.error.error_description || 'Supabase error';
        const err = new Error(msg);
        err.error = msg;
        err.details = res.error;
        throw err;
      }
      return res;
    }

    return {
      ping() {
        return sb.from('employees').select('id').limit(1).then(({ error }) => !error).catch(() => false);
      },

      getEmployees() {
        return sb.from('employees').select('*').order('id', { ascending: true }).then(r => {
          throwIfErr(r);
          return (r.data || []).map(rowToEmployee);
        });
      },

      addEmployee(data) {
        return sb.from('employees').select('id').order('id', { ascending: false }).limit(1).then(r0 => {
          throwIfErr(r0);
          const maxId = (r0.data && r0.data[0] && Number(r0.data[0].id)) || 0;
          const id = normalizeIntId(maxId + 1, Math.floor(Date.now() / 1000));
          const row = employeePayload(data, id, true);
          return sb.from('employees').insert(row).select('*').eq('id', id).maybeSingle().then(r => {
            throwIfErr(r);
            return rowToEmployee(r.data);
          });
        });
      },

      updateEmployee(id, data) {
        const row = employeePayload(data, Number(id), false);
        delete row.id;
        return sb.from('employees').update(row).eq('id', Number(id)).select('*').maybeSingle().then(r => {
          throwIfErr(r);
          return rowToEmployee(r.data);
        });
      },

      deleteEmployee(id, data) {
        const idNum = Number(id);
        return sb.from('employees').delete().eq('id', idNum).then(r => {
          throwIfErr(r);
          return null;
        });
      },

      getUsers() {
        return sb.from('users').select('*').order('id', { ascending: true }).then(r => {
          throwIfErr(r);
          return (r.data || []).map(rowToUser);
        });
      },

      addUser(data) {
        const id = Date.now();
        const row = {
          id,
          name: data.name || '',
          email: (data.email || '').toLowerCase().trim(),
          password: data.password || '',
          role: data.role || 'worker',
          employee_id: data.employeeId != null ? data.employeeId : null,
          created_at: isoNow(),
          last_login: null
        };
        return sb.from('users').insert(row).select('*').eq('id', id).maybeSingle().then(r => {
          throwIfErr(r);
          return rowToUser(r.data);
        });
      },

      updateUser(id, data) {
        const idNum = Number(id);
        return sb.from('users').select('*').eq('id', idNum).maybeSingle().then(r0 => {
          throwIfErr(r0);
          const cur = r0.data;
          if (!cur) return Promise.reject(new Error('Not found'));
          const email = (data.email !== undefined ? data.email : cur.email).toString().toLowerCase().trim();
          let password = cur.password;
          if (data.password !== undefined && String(data.password).trim().length >= 6) {
            password = data.password;
          }
          const upd = {
            name: data.name !== undefined ? data.name : cur.name,
            email,
            password,
            role: data.role !== undefined ? data.role : cur.role,
            employee_id: data.employeeId !== undefined ? data.employeeId : cur.employee_id
          };
          return sb.from('users').update(upd).eq('id', idNum).select('*').maybeSingle().then(r => {
            throwIfErr(r);
            return rowToUser(r.data);
          });
        });
      },

      deleteUser(id) {
        return sb.from('users').delete().eq('id', Number(id)).then(r => {
          throwIfErr(r);
          return null;
        });
      },

      getReferences() {
        return Promise.all([
          sb.from('ref_positions').select('name').order('name', { ascending: true }),
          sb.from('ref_departments').select('name').order('name', { ascending: true })
        ]).then(([p, d]) => {
          throwIfErr(p);
          throwIfErr(d);
          return {
            positions: (p.data || []).map(x => x.name),
            departments: (d.data || []).map(x => x.name)
          };
        });
      },

      addPosition(name) {
        const n = (name || '').toString().trim();
        if (!n) return Promise.reject({ error: 'name required' });
        return sb.from('ref_positions').insert({ name: n }, { onConflict: 'name', ignoreDuplicates: true }).then(() =>
          sb.from('ref_positions').select('name').order('name', { ascending: true })
        ).then(r => {
          throwIfErr(r);
          return (r.data || []).map(x => x.name);
        });
      },

      addDepartment(name) {
        const n = (name || '').toString().trim();
        if (!n) return Promise.reject({ error: 'name required' });
        return sb.from('ref_departments').insert({ name: n }, { onConflict: 'name', ignoreDuplicates: true }).then(() =>
          sb.from('ref_departments').select('name').order('name', { ascending: true })
        ).then(r => {
          throwIfErr(r);
          return (r.data || []).map(x => x.name);
        });
      },

      removePosition(name) {
        return sb.from('ref_positions').delete().eq('name', name).then(r => {
          throwIfErr(r);
          return null;
        });
      },

      removeDepartment(name) {
        return sb.from('ref_departments').delete().eq('name', name).then(r => {
          throwIfErr(r);
          return null;
        });
      },

      getVacancies() {
        return sb.from('vacancies').select('*').order('id', { ascending: true }).then(r => {
          throwIfErr(r);
          return (r.data || []).map(rowToVacancy);
        });
      },

      addVacancy(data) {
        return sb.from('vacancies').select('id').order('id', { ascending: false }).limit(1).then(r0 => {
          throwIfErr(r0);
          const maxId = (r0.data && r0.data[0] && Number(r0.data[0].id)) || 0;
          const id = normalizeIntId(maxId + 1, Math.floor(Date.now() / 1000));
          const row = {
            id,
            title: data.title || '',
            department: data.department || '',
            salary_from: data.salaryFrom ?? null,
            salary_to: data.salaryTo ?? null,
            requirements: data.requirements || null,
            created_at: isoNow(),
            updated_at: isoNow()
          };
          return sb.from('vacancies').insert(row).select('*').eq('id', id).maybeSingle().then(r => {
            throwIfErr(r);
            return rowToVacancy(r.data);
          });
        });
      },

      updateVacancy(id, data) {
        const row = {
          title: data.title || '',
          department: data.department || '',
          salary_from: data.salaryFrom ?? null,
          salary_to: data.salaryTo ?? null,
          requirements: data.requirements !== undefined ? data.requirements : null,
          updated_at: isoNow()
        };
        return sb.from('vacancies').update(row).eq('id', Number(id)).select('*').maybeSingle().then(r => {
          throwIfErr(r);
          return rowToVacancy(r.data);
        });
      },

      deleteVacancy(id) {
        const idNum = Number(id);
        return sb.from('vacancy_responses').delete().eq('vacancy_id', idNum).then(() =>
          sb.from('vacancies').delete().eq('id', idNum)
        ).then(r => {
          throwIfErr(r);
          return null;
        });
      },

      getVacancyResponses() {
        return sb.from('vacancy_responses').select('*').order('id', { ascending: true }).then(r => {
          throwIfErr(r);
          return (r.data || []).map(rowToVacancyResponse);
        });
      },

      addVacancyResponse(data) {
        const id = Date.now();
        const row = {
          id,
          vacancy_id: data.vacancyId,
          applicant_name: data.applicantName || null,
          applicant_email: data.applicantEmail || null,
          applicant_phone: data.applicantPhone || null,
          cover_message: data.coverMessage || null,
          status: data.status || 'pending',
          created_at: data.createdAt || isoNow(),
          updated_at: isoNow()
        };
        return sb.from('vacancy_responses').insert(row).select('*').eq('id', id).maybeSingle().then(r => {
          throwIfErr(r);
          return rowToVacancyResponse(r.data);
        });
      },

      updateVacancyResponse(id, data) {
        return sb.from('vacancy_responses').update({
          status: data.status || 'pending',
          updated_at: isoNow()
        }).eq('id', Number(id)).select('*').maybeSingle().then(r => {
          throwIfErr(r);
          return rowToVacancyResponse(r.data);
        });
      },

      getFlights() {
        return sb.from('flights').select('*').order('id', { ascending: true }).then(r => {
          throwIfErr(r);
          return (r.data || []).map(rowToFlight);
        });
      },

      addFlight(data) {
        const id = Date.now();
        const row = {
          id,
          title: data.title || '',
          date: data.date && String(data.date).trim() ? data.date : null,
          place: data.place || null,
          description: data.description || null,
          created_at: isoNow(),
          created_by: data.createdBy || ''
        };
        return sb.from('flights').insert(row).select('*').eq('id', id).maybeSingle().then(r => {
          throwIfErr(r);
          return rowToFlight(r.data);
        });
      },

      deleteFlight(id) {
        const idNum = Number(id);
        return sb.from('invitations').delete().eq('flight_id', idNum).then(() =>
          sb.from('flight_assignments').delete().eq('flight_id', idNum)
        ).then(() =>
          sb.from('flights').delete().eq('id', idNum)
        ).then(r => {
          throwIfErr(r);
          return null;
        });
      },

      getInvitations() {
        return sb.from('invitations').select('*').order('id', { ascending: true }).then(r => {
          throwIfErr(r);
          return (r.data || []).map(row => ({
            id: row.id,
            flightId: row.flight_id,
            flightTitle: row.flight_title,
            flightDate: row.flight_date,
            place: row.place,
            message: row.message,
            read: !!row.read_flag,
            createdAt: row.created_at
          }));
        });
      },

      addInvitation(data) {
        const id = Date.now();
        const row = {
          id,
          flight_id: data.flightId,
          flight_title: data.flightTitle || null,
          flight_date: data.flightDate || null,
          place: data.place || null,
          message: data.message || null,
          read_flag: data.read ? 1 : 0,
          created_at: isoNow()
        };
        return sb.from('invitations').insert(row).select('*').eq('id', id).maybeSingle().then(r => {
          throwIfErr(r);
          const x = r.data;
          return {
            id: x.id,
            flightId: x.flight_id,
            flightTitle: x.flight_title,
            flightDate: x.flight_date,
            place: x.place,
            message: x.message,
            read: !!x.read_flag,
            createdAt: x.created_at
          };
        });
      },

      markInvitationRead(id) {
        return sb.from('invitations').update({ read_flag: 1 }).eq('id', Number(id)).then(r => {
          throwIfErr(r);
          return null;
        });
      },

      getFlightAssignments() {
        return sb.from('flight_assignments').select('*').order('id', { ascending: true }).then(r => {
          throwIfErr(r);
          return (r.data || []).map(row => ({
            id: row.id,
            flightId: row.flight_id,
            employeeId: row.employee_id,
            employeeName: row.employee_name,
            createdAt: row.created_at
          }));
        });
      },

      addFlightAssignment(data) {
        const id = Date.now();
        const createdAt = isoNow();
        const row = {
          id,
          flight_id: data.flightId,
          employee_id: data.employeeId,
          employee_name: data.employeeName || null,
          created_at: createdAt
        };
        return sb.from('flight_assignments').insert(row).then(r => {
          throwIfErr(r);
          return { id, flightId: data.flightId, employeeId: data.employeeId, employeeName: data.employeeName, createdAt };
        });
      },

      deleteFlightAssignment(id) {
        return sb.from('flight_assignments').delete().eq('id', Number(id)).then(r => {
          throwIfErr(r);
          return null;
        });
      },

      getLeaves() {
        return sb.from('leaves').select('*').order('id', { ascending: true }).then(r => {
          throwIfErr(r);
          return (r.data || []).map(row => ({
            id: row.id,
            employeeId: row.employee_id,
            employeeName: row.employee_name,
            type: row.type,
            dateFrom: row.date_from,
            dateTo: row.date_to,
            comment: row.comment,
            createdAt: row.created_at
          }));
        });
      },

      addLeave(data) {
        return sb.from('leaves').select('id').order('id', { ascending: false }).limit(1).then(r0 => {
          throwIfErr(r0);
          const maxId = (r0.data && r0.data[0] && Number(r0.data[0].id)) || 0;
          const id = normalizeIntId(maxId + 1, Math.floor(Date.now() / 1000));
          const createdAt = isoNow();
          const row = {
            id,
            employee_id: Number(data.employeeId),
            employee_name: data.employeeName || null,
            type: data.type || 'отгул',
            date_from: data.dateFrom && String(data.dateFrom).trim() ? data.dateFrom : null,
            date_to: data.dateTo && String(data.dateTo).trim() ? data.dateTo : null,
            comment: data.comment || null,
            created_at: createdAt
          };
          return sb.from('leaves').insert(row).then(r => {
            throwIfErr(r);
            return {
              id,
              employeeId: Number(data.employeeId),
              employeeName: data.employeeName,
              type: row.type,
              dateFrom: row.date_from,
              dateTo: row.date_to,
              comment: data.comment,
              createdAt
            };
          });
        });
      },

      deleteLeave(id) {
        return sb.from('leaves').delete().eq('id', Number(id)).then(r => {
          throwIfErr(r);
          return null;
        });
      },

      getEmployeeDocuments(employeeId) {
        return sb.from('employee_documents').select('id, employee_id, title, description, url, created_at')
          .eq('employee_id', Number(employeeId))
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .then(r => {
            throwIfErr(r);
            return (r.data || []).map(x => ({
              id: x.id,
              employeeId: x.employee_id,
              title: x.title,
              description: x.description || '',
              url: x.url || '',
              createdAt: x.created_at
            }));
          });
      },

      addEmployeeDocument(employeeId, data) {
        const id = Date.now();
        const createdAt = isoNow();
        const t = (data.title || '').toString().trim();
        if (!t) return Promise.reject({ error: 'title required' });
        const row = {
          id,
          employee_id: Number(employeeId),
          title: t,
          description: data.description != null ? String(data.description) : null,
          url: data.url != null ? String(data.url) : null,
          created_at: createdAt
        };
        return sb.from('employee_documents').insert(row).select('*').eq('id', id).maybeSingle().then(r => {
          throwIfErr(r);
          const x = r.data;
          return {
            id: x.id,
            employeeId: x.employee_id,
            title: x.title,
            description: x.description || '',
            url: x.url || '',
            createdAt: x.created_at
          };
        });
      },

      deleteEmployeeDocument(id) {
        return sb.from('employee_documents').delete().eq('id', Number(id)).then(r => {
          throwIfErr(r);
          return null;
        });
      },

      updateEmployeeDocument(id, data) {
        const idNum = Number(id);
        return sb.from('employee_documents').select('id, employee_id, title, description, url, created_at').eq('id', idNum).maybeSingle().then(r0 => {
          throwIfErr(r0);
          const row = r0.data;
          if (!row) return Promise.reject(new Error('Not found'));
          const newTitle = data.title !== undefined ? String(data.title || '').trim() : (row.title || '');
          if (!newTitle) return Promise.reject({ error: 'title required' });
          const newDescription = data.description !== undefined ? (data.description != null ? String(data.description) : null) : row.description;
          return sb.from('employee_documents').update({ title: newTitle, description: newDescription }).eq('id', idNum)
            .select('id, employee_id, title, description, url, created_at').maybeSingle().then(r => {
              throwIfErr(r);
              const x = r.data;
              return {
                id: x.id,
                employeeId: x.employee_id,
                title: x.title,
                description: x.description || '',
                url: x.url || '',
                createdAt: x.created_at
              };
            });
        });
      },

      uploadEmployeeDocument(employeeId, formData) {
        const file = formData.get('file');
        const title = (formData.get('title') || '').toString().trim();
        const description = formData.get('description');
        if (!file || !file.size) return Promise.reject({ error: 'file required' });
        if (!title) return Promise.reject({ error: 'title required' });
        const id = Date.now();
        const createdAt = isoNow();
        const safe = (file.name || 'file').replace(/[^\w.\-]+/g, '_');
        const objectPath = Number(employeeId) + '/' + id + '_' + safe;
        return sb.storage.from(BUCKET).upload(objectPath, file, {
          contentType: file.type || undefined,
          upsert: false
        }).then(up => {
          if (up.error) throw up.error;
          const pub = sb.storage.from(BUCKET).getPublicUrl(objectPath);
          const publicUrl = pub.data.publicUrl;
          return sb.from('employee_documents').insert({
            id,
            employee_id: Number(employeeId),
            title,
            description: description != null ? String(description) : null,
            url: publicUrl,
            created_at: createdAt
          }).select('*').eq('id', id).maybeSingle().then(r => {
            throwIfErr(r);
            const x = r.data;
            return {
              id: x.id,
              employeeId: x.employee_id,
              title: x.title,
              description: x.description || '',
              url: x.url || '',
              createdAt: x.created_at
            };
          });
        });
      },

      getStats() {
        return sb.from('app_stats').select('value').eq('key', 'total_dismissed').maybeSingle().then(r => {
          throwIfErr(r);
          const v = r.data && r.data.value != null ? parseInt(r.data.value, 10) : 0;
          return { totalDismissed: isNaN(v) ? 0 : v };
        });
      },

      saveStats(data) {
        const totalDismissed = parseInt(data.totalDismissed, 10);
        if (isNaN(totalDismissed) || totalDismissed < 0) return Promise.reject({ error: 'totalDismissed required' });
        return sb.from('app_stats').upsert({ key: 'total_dismissed', value: String(totalDismissed) }, { onConflict: 'key' }).then(r => {
          throwIfErr(r);
          return { totalDismissed };
        });
      },

      saveDashboardStats(stats) {
        const s = stats || {};
        const rows = [
          { key: 'dash_total_employees', value: String(Number(s.total) || 0) },
          { key: 'dash_total_departments', value: String(Number(s.departments) || 0) },
          { key: 'dash_avg_salary', value: String(Number(s.avgSalary) || 0) },
          { key: 'dash_recent_hires', value: String(Number(s.recentHires) || 0) },
          { key: 'dash_total_vacancies', value: String(Number(s.vacancies) || 0) },
          { key: 'dash_total_vacancy_responses', value: String(Number(s.vacancyResponses) || 0) },
          { key: 'dash_total_flights', value: String(Number(s.flights) || 0) },
          { key: 'dash_total_leaves', value: String(Number(s.leaves) || 0) },
          { key: 'dash_updated_at', value: isoNow() }
        ];
        return sb.from('app_stats').upsert(rows, { onConflict: 'key' }).then(r => {
          throwIfErr(r);
          return { ok: true };
        });
      },

      getDismissed() {
        return sb.from('dismissed_employees').select('name, surname, department, dismissed_at, reason').order('dismissed_at', { ascending: false }).then(r => {
          throwIfErr(r);
          return (r.data || []).map(x => ({
            name: x.name,
            surname: x.surname,
            department: x.department,
            dismissedAt: x.dismissed_at,
            reason: x.reason || ''
          }));
        });
      },

      getErrors(query) {
        let q = sb.from('error_logs').select('id, message, source, stack, url, user_agent, reported_by, resolved, resolved_at, resolved_by, created_at').order('created_at', { ascending: false }).limit(500);
        if (query && query.resolved !== undefined) {
          q = q.eq('resolved', query.resolved ? 1 : 0);
        }
        return q.then(r => {
          throwIfErr(r);
          return (r.data || []).map(x => ({
            id: x.id,
            message: x.message,
            source: x.source || '',
            stack: x.stack || '',
            url: x.url || '',
            userAgent: x.user_agent || '',
            reportedBy: x.reported_by || null,
            resolved: !!x.resolved,
            resolvedAt: x.resolved_at || null,
            resolvedBy: x.resolved_by || null,
            createdAt: x.created_at
          }));
        });
      },

      addError(data) {
        const row = {
          message: String(data.message || '').trim(),
          source: data.source != null ? String(data.source).substring(0, 500) : null,
          stack: data.stack != null ? String(data.stack).substring(0, 4000) : null,
          url: data.url != null ? String(data.url).substring(0, 500) : null,
          user_agent: data.userAgent != null ? String(data.userAgent).substring(0, 500) : null,
          reported_by: data.reportedBy != null ? String(data.reportedBy).substring(0, 255) : null
        };
        if (!row.message) return Promise.reject({ error: 'message required' });
        return sb.from('error_logs').insert(row).select('id').maybeSingle().then(r => {
          throwIfErr(r);
          return { id: r.data.id };
        });
      },

      resolveError(id, data) {
        const resolvedVal = data.resolved === true || data.resolved === 1 ? 1 : 0;
        const now = isoNow();
        return sb.from('error_logs').update({
          resolved: resolvedVal,
          resolved_at: resolvedVal ? now : null,
          resolved_by: data.resolvedBy != null ? String(data.resolvedBy) : null
        }).eq('id', Number(id)).then(r => {
          throwIfErr(r);
          return { id: Number(id), resolved: !!resolvedVal };
        });
      },

      deleteError(id) {
        return sb.from('error_logs').delete().eq('id', Number(id)).then(r => {
          throwIfErr(r);
          return null;
        });
      },

      importLocalData(payload) {
        const p = payload || {};
        const employees = Array.isArray(p.employees) ? p.employees : [];
        const vacancies = Array.isArray(p.vacancies) ? p.vacancies : [];
        const flights = Array.isArray(p.flights) ? p.flights : [];
        const leaves = Array.isArray(p.leaves) ? p.leaves : [];
        let nextFallbackId = 1000000000;

        const employeesRows = employees.map(e => ({
          id: normalizeIntId(e.id, nextFallbackId++),
          name: e.name || '',
          surname: e.surname || '',
          patronymic: e.patronymic || null,
          birth_date: e.birthDate || null,
          position: e.position || '',
          department: e.department || '',
          email: e.email || '',
          phone: e.phone || '',
          address: e.address || null,
          salary: e.salary ?? 0,
          hire_date: e.hireDate || null,
          education: e.education || null,
          notes: e.notes || null,
          created_at: e.createdAt || isoNow(),
          updated_at: e.updatedAt || isoNow()
        })).filter(e => Number.isFinite(e.id));

        const vacanciesRows = vacancies.map(v => ({
          id: normalizeIntId(v.id, nextFallbackId++),
          title: v.title || '',
          department: v.department || '',
          salary_from: v.salaryFrom ?? null,
          salary_to: v.salaryTo ?? null,
          requirements: v.requirements != null ? String(v.requirements) : null,
          created_at: v.createdAt || isoNow(),
          updated_at: v.updatedAt || isoNow()
        })).filter(v => Number.isFinite(v.id));

        const flightsRows = flights.map(f => ({
          id: normalizeIntId(f.id, nextFallbackId++),
          title: f.title || '',
          date: f.date && String(f.date).trim() ? f.date : null,
          place: f.place || null,
          description: f.description || null,
          created_at: f.createdAt || isoNow(),
          created_by: f.createdBy || ''
        })).filter(f => Number.isFinite(f.id));

        const leavesRows = leaves.map(l => ({
          id: normalizeIntId(l.id, nextFallbackId++),
          employee_id: normalizeIntId(l.employeeId, null),
          employee_name: l.employeeName || null,
          type: l.type || 'отгул',
          date_from: l.dateFrom && String(l.dateFrom).trim() ? l.dateFrom : null,
          date_to: l.dateTo && String(l.dateTo).trim() ? l.dateTo : null,
          comment: l.comment || null,
          created_at: l.createdAt || isoNow()
        })).filter(l => Number.isFinite(l.id) && Number.isFinite(l.employee_id));

        const runInsert = (table, rows, onConflict) => {
          if (!rows.length) return Promise.resolve();
          return sb.from(table).upsert(rows, onConflict ? { onConflict } : undefined).then(r => {
            if (r.error) {
              const err = new Error((r.error && (r.error.message || r.error.error_description)) || 'Supabase error');
              err.table = table;
              err.details = r.error;
              throw err;
            }
            return r;
          });
        };

        return runInsert('employees', employeesRows, 'id')
          .then(() => runInsert('vacancies', vacanciesRows, 'id'))
          .then(() => runInsert('flights', flightsRows, 'id'))
          .then(() => runInsert('leaves', leavesRows, 'id'))
          .then(() => ({ ok: true }));
      },

      downloadDatabaseBackup() {
        const tables = [
          'employees',
          'vacancies',
          'flights',
          'leaves'
        ];
        const pageSize = 1000;
        function fetchAllRows(tableName) {
          const acc = [];
          function page(from) {
            const to = from + pageSize - 1;
            return sb.from(tableName).select('*').range(from, to).then(r => {
              if (r.error) throw r.error;
              const chunk = r.data || [];
              acc.push.apply(acc, chunk);
              if (chunk.length < pageSize) return acc;
              return page(from + pageSize);
            });
          }
          return page(0);
        }
        return Promise.all(tables.map(t => fetchAllRows(t))).then(rowsPerTable => {
          const payload = { exportedAt: isoNow(), source: 'supabase', tables: {} };
          for (let i = 0; i < tables.length; i++) {
            payload.tables[tables[i]] = rowsPerTable[i];
          }
          const day = new Date().toISOString().split('T')[0];
          const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
          return { blob, filename: 'cfith-supabase-export-' + day + '.json' };
        });
      }
    };
  };
})(typeof window !== 'undefined' ? window : this);
