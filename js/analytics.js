// analytics.js - Модуль аналитики с Chart.js
class AnalyticsManager {
    constructor(app) {
        this.app = app;
        this.charts = {};
  }
    getChartPalette() {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        return {
            textColor: isDark ? '#e5e7eb' : '#0f172a',
            gridColor: isDark ? 'rgba(148,163,184,0.2)' : 'rgba(100,116,139,0.25)',
            pieBorderColor: isDark ? '#020617' : '#ffffff'
        };
    }
    init() {
        if (typeof Chart === 'undefined') {
            return;
        }
        this.updateAnalytics();
        window.addEventListener('resize', () => {
            this.updateAnalytics();
        });
    }
    updateAnalytics() {
        const dismissedEl = document.getElementById('analytics-total-dismissed');
        const leavesEl = document.getElementById('analytics-leaves-this-year');

        // Берём реальное значение счётчика увольнений (после однократного обнуления в App.init)
        let totalDismissed = 0;
        try {
            totalDismissed = this.app.getTotalDismissed ? this.app.getTotalDismissed() : 0;
            if (!Number.isFinite(totalDismissed)) totalDismissed = 0;
        } catch (e) {
            totalDismissed = 0;
        }

        if (dismissedEl) dismissedEl.textContent = totalDismissed;
        if (leavesEl) leavesEl.textContent = this.app.getLeavesThisYearCount();

        this.updateTurnoverLabel(totalDismissed);
        this.renderDismissedList();
        this.renderLeavesList();
        this.renderPieDepartments();
        this.renderSalaryBar();
        this.renderSalaryHistogram();
        this.renderLeavesPerMonthChart();
    }

    updateTurnoverLabel(totalDismissed) {
        const labelEl = document.getElementById('analytics-turnover-label');
        if (!labelEl) return;
        const stats = this.app.getStatistics ? this.app.getStatistics() : { total: this.app.employees.length || 0 };
        const currentEmployees = stats.total || 0;
        const hiresApprox = currentEmployees + (totalDismissed || 0);
        if (hiresApprox === 0) {
            labelEl.textContent = '';
            return;
        }
        const ratio = hiresApprox > 0 ? (totalDismissed / hiresApprox) : 0;
        if (totalDismissed === 0) {
            labelEl.textContent = 'Текучки кадров нет — все сохраняются в штате.';
        } else if (ratio >= 0.4 && totalDismissed >= 3) {
            labelEl.textContent = 'Высокая текучесть кадров — стоит проанализировать причины увольнений.';
        } else if (ratio >= 0.2) {
            labelEl.textContent = 'Умеренная текучесть кадров — ситуация под контролем.';
        } else {
            labelEl.textContent = 'Кадровая ситуация стабильная — текучка низкая.';
        }
    }

    renderDismissedList() {
        const container = document.getElementById('analytics-dismissed-list');
        if (!container) return;
        const list = this.app.dismissedEmployees || [];
        if (list.length === 0) {
            // По требованию: не показываем текстовую сводку по уволенным, просто убираем блок
            container.innerHTML = '';
            return;
        }
        container.innerHTML = list.map(d => {
            const fio = [d.surname, d.name].filter(Boolean).join(' ').trim() || (d.name || '—');
            const dept = (d.department || '').trim() || '—';
            const dateStr = d.dismissedAt ? new Date(d.dismissedAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
            const reason = (d.reason || '').trim();
            const meta = [dept, dateStr].filter(Boolean).join(' · ') + (reason ? ` · ${this.escapeHtml(reason)}` : '');
            return `<div class="analytics-list-item"><span class="analytics-list-name">${this.escapeHtml(fio)}</span><span class="analytics-list-meta">${meta}</span></div>`;
        }).join('');
    }

    renderLeavesList() {
        const container = document.getElementById('analytics-leaves-list');
        if (!container) return;
        const year = new Date().getFullYear();
        const vacationLeaves = (this.app.leaves || []).filter(l => {
            if ((l.type || '').toString().trim() !== 'отпуск') return false;
            const from = new Date(l.dateFrom).getFullYear();
            const to = l.dateTo ? new Date(l.dateTo).getFullYear() : from;
            return from === year || to === year;
        });
        const employees = this.app.employees || [];
        const getEmployeeName = (id) => {
            const emp = employees.find(e => String(e.id) === String(id));
            return emp ? [emp.surname, emp.name].filter(Boolean).join(' ').trim() || (emp.name || '—') : 'Неизвестный';
        };
        const formatDateShort = (d) => d ? new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
        const formatDateLong = (d) => d ? new Date(d).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
        if (vacationLeaves.length === 0) {
            container.innerHTML = '<p class="analytics-list-empty">В этом году отпусков не было</p>';
            return;
        }
        container.innerHTML = vacationLeaves.map(l => {
            const name = getEmployeeName(l.employeeId);
            const range = `${formatDateShort(l.dateFrom)} — ${formatDateShort(l.dateTo)}`;
            const emp = employees.find(e => String(e.id) === String(l.employeeId));
            const fullName = emp ? [emp.surname, emp.name, emp.patronymic].filter(Boolean).join(' ').trim() || (emp.name || '—') : (l.employeeName || 'Неизвестный');
            const position = emp ? (emp.position || '—') : '—';
            const department = emp ? (emp.department || '—') : '—';
            const periodLong = `${formatDateLong(l.dateFrom)} — ${formatDateLong(l.dateTo)}`;
            const comment = (l.comment || '').trim();
            const detailHtml = `
                <div class="leave-detail-inline">
                    <div class="leave-detail-inner">
                        <div class="leave-detail-grid">
                            <span class="leave-detail-label">Должность</span><span class="leave-detail-value">${this.escapeHtml(position)}</span>
                            <span class="leave-detail-label">Отдел</span><span class="leave-detail-value">${this.escapeHtml(department)}</span>
                            <span class="leave-detail-label">Период</span><span class="leave-detail-value">${periodLong}</span>
                            ${comment ? `<span class="leave-detail-label">Комментарий</span><span class="leave-detail-value">${this.escapeHtml(comment)}</span>` : ''}
                        </div>
                    </div>
                </div>
            `;
            return `<div class="analytics-leave-row" data-leave-id="${this.escapeHtml(String(l.id))}">
                <div class="analytics-list-item analytics-leave-item" role="button" tabindex="0">
                    <span class="analytics-list-name">${this.escapeHtml(name)}</span>
                    <span class="analytics-list-meta">${range}</span>
                    <span class="leave-item-chevron" aria-hidden="true"><i class="fas fa-chevron-down"></i></span>
                </div>
                ${detailHtml}
            </div>`;
        }).join('');
        this.bindLeavesListClick(container);
    }

    bindLeavesListClick(container) {
        if (!container) return;
        const self = this;
        container.removeEventListener('click', self._leaveListClickHandler);
        self._leaveListClickHandler = function(ev) {
            const row = ev.target.closest('.analytics-leave-row');
            const item = ev.target.closest('.analytics-leave-item');
            if (!row || !item) return;
            const wasExpanded = row.classList.contains('expanded');
            container.querySelectorAll('.analytics-leave-row.expanded').forEach(r => r.classList.remove('expanded'));
            if (!wasExpanded) row.classList.add('expanded');
        };
        container.addEventListener('click', self._leaveListClickHandler);
        container.removeEventListener('keydown', self._leaveListKeyHandler);
        self._leaveListKeyHandler = function(ev) {
            if (ev.key !== 'Enter' && ev.key !== ' ') return;
            const item = ev.target.closest('.analytics-leave-item');
            if (!item) return;
            ev.preventDefault();
            const row = item.closest('.analytics-leave-row');
            if (row) row.click();
        };
        container.addEventListener('keydown', self._leaveListKeyHandler);
    }

    escapeHtml(s) {
        if (s == null) return '';
        const div = document.createElement('div');
        div.textContent = s;
        return div.innerHTML;
    }
  renderPieDepartments() {
        const employees = this.app.employees;
        const canvas = document.getElementById('departments-pie');
        const empty = document.getElementById('departments-pie-empty');
        if (!canvas) return;
        const ctx = canvas.getContext && canvas.getContext('2d') ? canvas.getContext('2d') : canvas;
        if (this.charts.departmentsPie) { this.charts.departmentsPie.destroy(); }

        const countByDept = {};
        employees.forEach(emp => {
            if (emp.department) countByDept[emp.department] = (countByDept[emp.department] || 0) + 1;
        });
        const depts = Object.keys(countByDept);
        const counts = Object.values(countByDept);
        if (depts.length === 0) {
            canvas.style.display = 'none';
            if (empty) empty.style.display = 'flex';
            return;
        }
        canvas.style.display = 'block';
        if (empty) empty.style.display = 'none';

        const colors = this.generateColors(depts.length, 0.9);
        const palette = this.getChartPalette();

        this.charts.departmentsPie = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: depts,
                datasets: [{
                    data: counts,
                    backgroundColor: colors,
                    borderColor: palette.pieBorderColor,
                    borderWidth: 2,
                    hoverBorderWidth: 3,
                    hoverOffset: 8
                }]
            },
            options: {
                cutout: '55%',
                layout: { padding: 8 },
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            font: { size: 14, weight: '500' },
                            color: palette.textColor,
                            usePointStyle: true,
                            pointStyle: 'circle',
                            padding: 16
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(15,23,42,0.95)',
                        borderColor: 'rgba(148,163,184,0.7)',
                        borderWidth: 1.5,
                        padding: 10,
                        titleFont: { size: 14, weight: '600' },
                        bodyFont: { size: 13 }
                    },
                    title: { display: false }
                },
                responsive: true
            }
        });
  }

  renderSalaryBar() {
    const employees = this.app.employees;
    const canvas = document.getElementById('salary-bar');
    const empty = document.getElementById('salary-bar-empty');
        if (!canvas) return;
    const ctx = canvas.getContext && canvas.getContext('2d') ? canvas.getContext('2d') : canvas;
    if (this.charts.salaryBar) { this.charts.salaryBar.destroy(); }
    // Группируем и считаем среднюю зарплату по отделам
    const salaryByDept = {};
        employees.forEach(emp => {
      if (emp.department && emp.salary) {
        if (!salaryByDept[emp.department]) salaryByDept[emp.department] = {sum:0,count:0};
        salaryByDept[emp.department].sum += emp.salary;
        salaryByDept[emp.department].count += 1;
      }
    });
    const depts = Object.keys(salaryByDept);
    const avgSalaries = depts.map(d=>Math.round(salaryByDept[d].sum/salaryByDept[d].count));
    if (depts.length === 0) {
      canvas.style.display = 'none'; if (empty) empty.style.display = 'flex';
            return;
        }
    canvas.style.display = 'block'; if (empty) empty.style.display = 'none';
    const colors = this.generateColors(depts.length, 0.8);
    const palette = this.getChartPalette();
    this.charts.salaryBar = new Chart(ctx, {
      type: 'bar',
      data: {
          labels: depts,
          datasets: [{
              label: 'Средняя зарплата',
              data: avgSalaries,
              backgroundColor: colors,
              borderRadius: 10,
              borderSkipped: false,
              maxBarThickness: 42
          }]
      },
      options: {
        indexAxis: 'y',
        plugins: {
            legend: { display: false },
            title: { display: false },
            tooltip: {
                backgroundColor: 'rgba(15,23,42,0.95)',
                borderColor: 'rgba(148,163,184,0.7)',
                borderWidth: 1.5,
                padding: 10,
                titleFont: { size: 14, weight: '600' },
                bodyFont: { size: 13 },
                callbacks: {
                    label: (ctx) => {
                        const v = ctx.parsed.x || 0;
                        return v.toLocaleString('ru-RU') + ' ₽';
                    }
                }
            }
        },
        scales: {
            x: {
                beginAtZero: true,
                ticks: {
                    font: { size: 14 },
                    color: palette.textColor,
                    callback: val => val + '₽'
                },
                grid: {
                    color: palette.gridColor,
                    drawBorder: false
                }
            },
            y: {
                ticks: {
                    font: { size: 14 },
                    color: palette.textColor
                },
                grid: {
                    display: false,
                    drawBorder: false
                }
            }
        },
        responsive: true
      }
    });
  }
  renderSalaryHistogram() {
        const employees = this.app.employees;
    const canvas = document.getElementById('salary-hist');
    const empty = document.getElementById('salary-hist-empty');
        if (!canvas) return;
    const ctx = canvas.getContext && canvas.getContext('2d') ? canvas.getContext('2d') : canvas;
    if (this.charts.salaryHist) { this.charts.salaryHist.destroy(); }
    const salaries = employees.map(e=>e.salary).filter(Boolean).sort((a,b)=>a-b);
    if (!salaries.length) { canvas.style.display='none'; if (empty) empty.style.display='flex'; return; }
    // Группировка по бинам (10 диапазонов)
    const min = Math.min(...salaries), max = Math.max(...salaries);
    const binSize = Math.ceil((max-min+1)/10)||1;
    const bins = Array.from({length:10},(_,i)=>({from:min+i*binSize, to: min+(i+1)*binSize-1, count:0}));
    salaries.forEach(s => {
      const idx = Math.min(Math.floor((s-min)/binSize), bins.length-1);
      bins[idx].count++;
    });
    const labels = bins.map(b=>`${b.from.toLocaleString('ru-RU')}–${b.to.toLocaleString('ru-RU')}`);
    const data = bins.map(b=>b.count);
    const colors = this.generateColors(bins.length, 0.85);
    const palette = this.getChartPalette();
    this.charts.salaryHist = new Chart(ctx, {
      type: 'bar',
      data: {
          labels: labels,
          datasets: [{
              label: 'Кол-во сотрудников',
              data,
              backgroundColor: colors,
              borderRadius: 6,
              borderSkipped: false,
              maxBarThickness: 40
          }]
      },
      options: {
        plugins: {
            legend: { display: false },
            title: { display: false },
            tooltip: {
                backgroundColor: 'rgba(15,23,42,0.95)',
                borderColor: 'rgba(148,163,184,0.7)',
                borderWidth: 1.5,
                padding: 10,
                titleFont: { size: 14, weight: '600' },
                bodyFont: { size: 13 }
            }
        },
        scales: {
            x: {
                ticks: {
                    font: { size: 12 },
                    color: palette.textColor
                },
                grid: {
                    color: palette.gridColor,
                    drawBorder: false
                }
            },
            y: {
                beginAtZero: true,
                ticks: {
                    font: { size: 14 },
                    color: palette.textColor
                },
                grid: {
                    color: palette.gridColor,
                    drawBorder: false
                }
            }
        },
        responsive: true
      }
    });
    canvas.style.display='block'; if (empty) empty.style.display='none';
  }

  // Новые сотрудники по месяцам (за год)
  renderHiresPerMonth() {
    const employees = this.app.employees || [];
    const canvas = document.getElementById('hires-line');
    const empty = document.getElementById('hires-line-empty');
    if (!canvas) return;
    const ctx = canvas.getContext && canvas.getContext('2d') ? canvas.getContext('2d') : canvas;
    if (this.charts.hiresLine) { this.charts.hiresLine.destroy(); }

    const year = new Date().getFullYear();
    const months = ['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'];
    const counts = Array(12).fill(0);
    employees.forEach(emp => {
        if (!emp.hireDate) return;
        const d = new Date(emp.hireDate);
        if (d.getFullYear() !== year) return;
        const m = d.getMonth();
        counts[m] += 1;
    });
    const hasData = counts.some(c => c > 0);
    if (!hasData) {
        canvas.style.display = 'none';
        if (empty) empty.style.display = 'flex';
        return;
    }
    canvas.style.display = 'block';
    if (empty) empty.style.display = 'none';
    const palette = this.getChartPalette();

    this.charts.hiresLine = new Chart(ctx, {
        type: 'line',
        data: {
            labels: months,
            datasets: [{
                label: 'Новых сотрудников',
                data: counts,
                borderColor: '#38BDF8',
                backgroundColor: 'rgba(56,189,248,0.25)',
                borderWidth: 2,
                tension: 0.3,
                fill: true,
                pointRadius: 4,
                pointBackgroundColor: '#38BDF8'
            }]
        },
        options: {
            plugins: {
                legend: { display: false },
                title: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(15,23,42,0.95)',
                    borderColor: 'rgba(148,163,184,0.7)',
                    borderWidth: 1.5,
                    padding: 10,
                    titleFont: { size: 14, weight: '600' },
                    bodyFont: { size: 13 }
                }
            },
            scales: {
                x: {
                    ticks: { font: { size: 12 }, color: palette.textColor },
                    grid: { color: palette.gridColor, drawBorder: false }
                },
                y: {
                    beginAtZero: true,
                    ticks: { font: { size: 13 }, color: palette.textColor, stepSize: 1 },
                    grid: { color: palette.gridColor, drawBorder: false }
                }
            },
            responsive: true
        }
    });
  }

  // Отпуска по месяцам (за год)
  renderLeavesPerMonthChart() {
    const leaves = this.app.leaves || [];
    const canvas = document.getElementById('leaves-months-bar');
    const empty = document.getElementById('leaves-months-bar-empty');
    if (!canvas) return;
    const ctx = canvas.getContext && canvas.getContext('2d') ? canvas.getContext('2d') : canvas;
    if (this.charts.leavesPerMonth) { this.charts.leavesPerMonth.destroy(); }

    const year = new Date().getFullYear();
    const months = ['Янв','Фев','Мар','Апр','Май','Июн','Июл','Авг','Сен','Окт','Ноя','Дек'];
    const counts = Array(12).fill(0);
    leaves.forEach(l => {
        if ((l.type || '').toString().trim() !== 'отпуск') return;
        if (!l.dateFrom) return;
        const d = new Date(l.dateFrom);
        if (d.getFullYear() !== year) return;
        const m = d.getMonth();
        counts[m] += 1;
    });
    const hasData = counts.some(c => c > 0);
    if (!hasData) {
        canvas.style.display = 'none';
        if (empty) empty.style.display = 'flex';
        return;
    }
    canvas.style.display = 'block';
    if (empty) empty.style.display = 'none';

    const colors = this.generateColors(12, 0.85);
    const palette = this.getChartPalette();
    this.charts.leavesPerMonth = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: months,
            datasets: [{
                label: 'Отпуска',
                data: counts,
                backgroundColor: colors,
                borderRadius: 8,
                borderSkipped: false,
                maxBarThickness: 40
            }]
        },
        options: {
            plugins: {
                legend: { display: false },
                title: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(15,23,42,0.95)',
                    borderColor: 'rgba(148,163,184,0.7)',
                    borderWidth: 1.5,
                    padding: 10,
                    titleFont: { size: 14, weight: '600' },
                    bodyFont: { size: 13 }
                }
            },
            scales: {
                x: {
                    ticks: { font: { size: 12 }, color: palette.textColor },
                    grid: { color: palette.gridColor, drawBorder: false }
                },
                y: {
                    beginAtZero: true,
                    ticks: { font: { size: 13 }, color: palette.textColor, stepSize: 1 },
                    grid: { color: palette.gridColor, drawBorder: false }
                }
            },
            responsive: true
        }
    });
  }

  generateColors(n,opacity=1) {
    // Функция генерации современного цветового набора
    const colors=[
      '#2563EB','#38BDF8','#22D3EE','#34D399','#FBBF24','#F87171','#A78BFA','#F472B6','#F59E42','#60A5FA',
      '#10B981','#F43F5E','#6366F1','#F97316','#3B82F6','#0EA5E9','#4B5563','#FF9D6B','#0081A7','#00AFB9'
    ];
    return Array.from({length:n},(_,i)=>{
      const c=colors[i%colors.length];
      if (opacity >= 1) return c;
      const r=parseInt(c.slice(1,3),16), g=parseInt(c.slice(3,5),16), b=parseInt(c.slice(5,7),16);
      return `rgba(${r}, ${g}, ${b}, ${opacity})`;
    });
  }
}
// Экспорт для app/app.js (если надо)
    window.AnalyticsManager = AnalyticsManager;
