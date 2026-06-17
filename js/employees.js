// Модуль управления сотрудниками
class EmployeeManager {
    constructor() {
        this.employees = [];
        this.init();
    }

    init() {
        this.loadEmployees();
    }

    // Загрузка сотрудников из localStorage
    loadEmployees() {
        const employees = localStorage.getItem('employees');
        this.employees = employees ? JSON.parse(employees) : [];
    }

    // Сохранение сотрудников в localStorage
    saveEmployees() {
        localStorage.setItem('employees', JSON.stringify(this.employees));
    }

    // Добавление нового сотрудника
    addEmployee(employeeData) {
        const validation = this.validateEmployee(employeeData);
        if (!validation.isValid) {
            return { success: false, message: validation.message };
        }

        const newEmployee = {
            id: Date.now(),
            ...employeeData,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };

        this.employees.push(newEmployee);
        this.saveEmployees();
        
        return { success: true, message: 'Сотрудник успешно добавлен!', employee: newEmployee };
    }

    // Обновление данных сотрудника
    updateEmployee(id, employeeData) {
        const index = this.employees.findIndex(emp => emp.id === id);
        if (index === -1) {
            return { success: false, message: 'Сотрудник не найден' };
        }

        const validation = this.validateEmployee(employeeData);
        if (!validation.isValid) {
            return { success: false, message: validation.message };
        }

        this.employees[index] = {
            ...this.employees[index],
            ...employeeData,
            updatedAt: new Date().toISOString()
        };

        this.saveEmployees();
        
        return { success: true, message: 'Данные сотрудника обновлены!', employee: this.employees[index] };
    }

    // Удаление сотрудника
    deleteEmployee(id) {
        const index = this.employees.findIndex(emp => emp.id === id);
        if (index === -1) {
            return { success: false, message: 'Сотрудник не найден' };
        }

        const deletedEmployee = this.employees.splice(index, 1)[0];
        this.saveEmployees();
        
        return { success: true, message: 'Сотрудник удален!', employee: deletedEmployee };
    }

    // Получение сотрудника по ID
    getEmployee(id) {
        return this.employees.find(emp => emp.id === id);
    }

    // Получение всех сотрудников
    getAllEmployees() {
        return [...this.employees];
    }

    // Поиск сотрудников
    searchEmployees(query, filters = {}) {
        let results = [...this.employees];

        // Текстовый поиск
        if (query && query.trim()) {
            const searchTerm = query.toLowerCase().trim();
            results = results.filter(emp => 
                emp.name.toLowerCase().includes(searchTerm) ||
                emp.surname.toLowerCase().includes(searchTerm) ||
                emp.position.toLowerCase().includes(searchTerm) ||
                emp.department.toLowerCase().includes(searchTerm) ||
                emp.email.toLowerCase().includes(searchTerm) ||
                emp.phone.includes(searchTerm)
            );
        }

        // Фильтрация по отделу
        if (filters.department && filters.department !== 'all') {
            results = results.filter(emp => emp.department === filters.department);
        }

        // Фильтрация по должности
        if (filters.position && filters.position !== 'all') {
            results = results.filter(emp => emp.position === filters.position);
        }

        // Фильтрация по зарплате
        if (filters.minSalary) {
            results = results.filter(emp => emp.salary >= parseInt(filters.minSalary));
        }

        if (filters.maxSalary) {
            results = results.filter(emp => emp.salary <= parseInt(filters.maxSalary));
        }

        // Фильтрация по дате найма
        if (filters.hireDateFrom) {
            results = results.filter(emp => new Date(emp.hireDate) >= new Date(filters.hireDateFrom));
        }

        if (filters.hireDateTo) {
            results = results.filter(emp => new Date(emp.hireDate) <= new Date(filters.hireDateTo));
        }

        return results;
    }

    // Сортировка сотрудников
    sortEmployees(employees, sortBy, sortOrder = 'asc') {
        return employees.sort((a, b) => {
            let aValue = a[sortBy];
            let bValue = b[sortBy];

            // Обработка строк
            if (typeof aValue === 'string') {
                aValue = aValue.toLowerCase();
                bValue = bValue.toLowerCase();
            }

            // Обработка дат
            if (sortBy === 'hireDate' || sortBy === 'createdAt') {
                aValue = new Date(aValue);
                bValue = new Date(bValue);
            }

            if (sortOrder === 'asc') {
                return aValue > bValue ? 1 : -1;
            } else {
                return aValue < bValue ? 1 : -1;
            }
        });
    }

    // Валидация данных сотрудника
    validateEmployee(employeeData) {
        const { name, surname, position, department, email, phone, salary, hireDate } = employeeData;

        if (!name || name.trim().length < 2) {
            return { isValid: false, message: 'Имя должно содержать минимум 2 символа' };
        }

        if (!surname || surname.trim().length < 2) {
            return { isValid: false, message: 'Фамилия должна содержать минимум 2 символа' };
        }

        if (!position || position.trim().length < 2) {
            return { isValid: false, message: 'Должность должна содержать минимум 2 символа' };
        }

        if (!department || department.trim().length < 2) {
            return { isValid: false, message: 'Отдел должен содержать минимум 2 символа' };
        }

        if (!this.isValidEmail(email)) {
            return { isValid: false, message: 'Неверный формат email' };
        }

        if (!this.isValidPhone(phone)) {
            return { isValid: false, message: 'Неверный формат телефона' };
        }

        if (!salary || salary < 0) {
            return { isValid: false, message: 'Зарплата должна быть положительным числом' };
        }

        if (!hireDate) {
            return { isValid: false, message: 'Укажите дату найма' };
        }

        // Проверка на уникальность email
        const existingEmployee = this.employees.find(emp => 
            emp.email.toLowerCase() === email.toLowerCase().trim()
        );
        if (existingEmployee) {
            return { isValid: false, message: 'Сотрудник с таким email уже существует' };
        }

        return { isValid: true };
    }

    // Валидация email
    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    // Валидация телефона
    isValidPhone(phone) {
        const phoneRegex = /^[\+]?[0-9\s\-\(\)]{10,}$/;
        return phoneRegex.test(phone);
    }

    // Получение уникальных отделов
    getDepartments() {
        const departments = [...new Set(this.employees.map(emp => emp.department))];
        return departments.sort();
    }

    // Получение уникальных должностей
    getPositions() {
        const positions = [...new Set(this.employees.map(emp => emp.position))];
        return positions.sort();
    }

    // Статистика сотрудников
    getStatistics() {
        const total = this.employees.length;
        const departments = this.getDepartments().length;
        const positions = this.getPositions().length;
        
        const avgSalary = total > 0 ? 
            Math.round(this.employees.reduce((sum, emp) => sum + emp.salary, 0) / total) : 0;

        const departmentStats = this.getDepartments().map(dept => ({
            name: dept,
            count: this.employees.filter(emp => emp.department === dept).length
        }));

        const recentHires = this.employees.filter(emp => {
            const hireDate = new Date(emp.hireDate);
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            return hireDate >= thirtyDaysAgo;
        }).length;

        return {
            total,
            departments,
            positions,
            avgSalary,
            departmentStats,
            recentHires
        };
    }

    // Экспорт данных
    exportToCSV() {
        if (this.employees.length === 0) {
            return null;
        }

        const headers = ['ID', 'Имя', 'Фамилия', 'Должность', 'Отдел', 'Email', 'Телефон', 'Зарплата', 'Дата найма'];
        const rows = this.employees.map(emp => [
            emp.id,
            emp.name,
            emp.surname,
            emp.position,
            emp.department,
            emp.email,
            emp.phone,
            emp.salary,
            new Date(emp.hireDate).toLocaleDateString('ru-RU')
        ]);

        const csvContent = [headers, ...rows]
            .map(row => row.map(field => `"${field}"`).join(','))
            .join('\n');

        return csvContent;
    }

    // Импорт данных
    importFromCSV(csvContent) {
        try {
            const lines = csvContent.split('\n');
            const headers = lines[0].split(',').map(h => h.replace(/"/g, ''));
            
            const importedEmployees = [];
            const errors = [];

            for (let i = 1; i < lines.length; i++) {
                if (lines[i].trim()) {
                    const values = lines[i].split(',').map(v => v.replace(/"/g, ''));
                    
                    if (values.length === headers.length) {
                        const employeeData = {
                            name: values[1],
                            surname: values[2],
                            position: values[3],
                            department: values[4],
                            email: values[5],
                            phone: values[6],
                            salary: parseInt(values[7]),
                            hireDate: new Date(values[8]).toISOString().split('T')[0]
                        };

                        const validation = this.validateEmployee(employeeData);
                        if (validation.isValid) {
                            importedEmployees.push(employeeData);
                        } else {
                            errors.push(`Строка ${i + 1}: ${validation.message}`);
                        }
                    } else {
                        errors.push(`Строка ${i + 1}: Неверное количество полей`);
                    }
                }
            }

            return {
                success: true,
                imported: importedEmployees.length,
                errors: errors
            };
        } catch (error) {
            return {
                success: false,
                message: 'Ошибка при импорте файла',
                error: error.message
            };
        }
    }
}

// Экспорт для использования в других модулях
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EmployeeManager;
}
