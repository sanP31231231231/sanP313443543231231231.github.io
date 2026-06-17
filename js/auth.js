// Модуль аутентификации
class AuthManager {
    constructor() {
        this.currentUser = null;
        this.init();
    }

    init() {
        this.loadUserData();
    }

    loadUserData() {
        const userData = localStorage.getItem('currentUser');
        if (userData) {
            this.currentUser = JSON.parse(userData);
        }
    }

    saveUserData() {
        if (this.currentUser) {
            localStorage.setItem('currentUser', JSON.stringify(this.currentUser));
        } else {
            localStorage.removeItem('currentUser');
        }
    }

    // Регистрация нового пользователя
    register(userData) {
        const { name, email, password, confirmPassword } = userData;
        
        // Валидация
        if (!this.validateRegistration(userData)) {
            return { success: false, message: 'Проверьте правильность заполнения полей' };
        }

        const users = this.getUsers();
        
        // Проверка на существующего пользователя
        if (users.find(u => u.email === email)) {
            return { success: false, message: 'Пользователь с таким email уже существует' };
        }

        // Создание нового пользователя
        const newUser = {
            id: Date.now(),
            name: name.trim(),
            email: email.toLowerCase().trim(),
            password: this.hashPassword(password),
            role: 'user',
            createdAt: new Date().toISOString(),
            lastLogin: null
        };

        users.push(newUser);
        localStorage.setItem('users', JSON.stringify(users));
        
        return { success: true, message: 'Регистрация успешна! Теперь вы можете войти в систему.' };
    }

    // Вход в систему
    login(email, password) {
        const users = this.getUsers();
        const user = users.find(u => u.email === email.toLowerCase().trim());
        
        if (!user) {
            return { success: false, message: 'Пользователь не найден' };
        }

        if (!this.verifyPassword(password, user.password)) {
            return { success: false, message: 'Неверный пароль' };
        }

        // Обновление времени последнего входа
        user.lastLogin = new Date().toISOString();
        localStorage.setItem('users', JSON.stringify(users));

        this.currentUser = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            createdAt: user.createdAt,
            lastLogin: user.lastLogin
        };
        
        this.saveUserData();
        
        return { success: true, message: 'Успешный вход в систему!', user: this.currentUser };
    }

    // Выход из системы
    logout() {
        this.currentUser = null;
        this.saveUserData();
        return { success: true, message: 'Вы вышли из системы' };
    }

    // Получение всех пользователей
    getUsers() {
        const users = localStorage.getItem('users');
        return users ? JSON.parse(users) : [];
    }

    // Проверка авторизации
    isAuthenticated() {
        return this.currentUser !== null;
    }

    // Получение текущего пользователя
    getCurrentUser() {
        return this.currentUser;
    }

    // Валидация регистрации
    validateRegistration(userData) {
        const { name, email, password, confirmPassword } = userData;
        
        if (!name || name.trim().length < 2) {
            return false;
        }
        
        if (!this.isValidEmail(email)) {
            return false;
        }
        
        if (!password || password.length < 6) {
            return false;
        }
        
        if (password !== confirmPassword) {
            return false;
        }
        
        return true;
    }

    // Валидация email
    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    // Хеширование пароля (простое для демонстрации)
    hashPassword(password) {
        // В реальном приложении используйте bcrypt или аналогичную библиотеку
        return btoa(password + 'salt');
    }

    // Проверка пароля
    verifyPassword(password, hashedPassword) {
        return this.hashPassword(password) === hashedPassword;
    }

    // Сброс пароля (заглушка)
    resetPassword(email) {
        const users = this.getUsers();
        const user = users.find(u => u.email === email);
        
        if (!user) {
            return { success: false, message: 'Пользователь не найден' };
        }
        
        // В реальном приложении здесь была бы отправка email
        return { success: true, message: 'Инструкции по сбросу пароля отправлены на email' };
    }

    // Изменение пароля
    changePassword(currentPassword, newPassword) {
        if (!this.isAuthenticated()) {
            return { success: false, message: 'Необходимо войти в систему' };
        }

        const users = this.getUsers();
        const userIndex = users.findIndex(u => u.id === this.currentUser.id);
        
        if (userIndex === -1) {
            return { success: false, message: 'Пользователь не найден' };
        }

        if (!this.verifyPassword(currentPassword, users[userIndex].password)) {
            return { success: false, message: 'Текущий пароль неверен' };
        }

        if (newPassword.length < 6) {
            return { success: false, message: 'Новый пароль должен содержать минимум 6 символов' };
        }

        users[userIndex].password = this.hashPassword(newPassword);
        localStorage.setItem('users', JSON.stringify(users));
        
        return { success: true, message: 'Пароль успешно изменен' };
    }

    // Обновление профиля
    updateProfile(profileData) {
        if (!this.isAuthenticated()) {
            return { success: false, message: 'Необходимо войти в систему' };
        }

        const { name, email } = profileData;
        
        if (!name || name.trim().length < 2) {
            return { success: false, message: 'Имя должно содержать минимум 2 символа' };
        }
        
        if (!this.isValidEmail(email)) {
            return { success: false, message: 'Неверный формат email' };
        }

        const users = this.getUsers();
        const userIndex = users.findIndex(u => u.id === this.currentUser.id);
        
        if (userIndex === -1) {
            return { success: false, message: 'Пользователь не найден' };
        }

        // Проверка на уникальность email
        const existingUser = users.find(u => u.email === email.toLowerCase().trim() && u.id !== this.currentUser.id);
        if (existingUser) {
            return { success: false, message: 'Пользователь с таким email уже существует' };
        }

        users[userIndex].name = name.trim();
        users[userIndex].email = email.toLowerCase().trim();
        localStorage.setItem('users', JSON.stringify(users));

        // Обновление текущего пользователя
        this.currentUser.name = name.trim();
        this.currentUser.email = email.toLowerCase().trim();
        this.saveUserData();
        
        return { success: true, message: 'Профиль успешно обновлен' };
    }

    // Удаление аккаунта
    deleteAccount(password) {
        if (!this.isAuthenticated()) {
            return { success: false, message: 'Необходимо войти в систему' };
        }

        const users = this.getUsers();
        const userIndex = users.findIndex(u => u.id === this.currentUser.id);
        
        if (userIndex === -1) {
            return { success: false, message: 'Пользователь не найден' };
        }

        if (!this.verifyPassword(password, users[userIndex].password)) {
            return { success: false, message: 'Неверный пароль' };
        }

        users.splice(userIndex, 1);
        localStorage.setItem('users', JSON.stringify(users));
        
        this.currentUser = null;
        this.saveUserData();
        
        return { success: true, message: 'Аккаунт успешно удален' };
    }
}

// Экспорт для использования в других модулях
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AuthManager;
}
