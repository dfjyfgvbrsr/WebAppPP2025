document.addEventListener('DOMContentLoaded', async () => {
    await loadDepartments();
    setupEventListeners();
    openLoginModal();
});

// Загрузка отделов
async function loadDepartments() {
    const response = await fetch('/api/departments');
    const departments = await response.json();

    const departmentSelect = document.getElementById('department');
    const filterDepartmentSelect = document.getElementById('filter-department');

    departments.forEach(dept => {
        const option = document.createElement('option');
        option.value = dept.id;
        option.text = dept.departmentName;
        departmentSelect.append(option);
        filterDepartmentSelect.append(option.cloneNode(true));
    });

    // Загрузка отделов в таблицу
    const departmentsTableBody = document.querySelector('#departments-table tbody');
    departmentsTableBody.innerHTML = '';

    departments.forEach(dept => {
        const row = createDepartmentRow(dept);
        departmentsTableBody.appendChild(row);
    });
}

function openLoginModal() {
    document.getElementById('login-modal').style.display = 'block';
}

function closeLoginModal() {
    document.getElementById('login-modal').style.display = 'none';
}

function openRegisterModal() {
    document.getElementById('register-modal').style.display = 'block';
}

function closeRegisterModal() {
    document.getElementById('register-modal').style.display = 'none';
}

// Авторизация
async function login() {
    const login = document.getElementById('login').value;
    const password = document.getElementById('password').value;

    const response = await fetch('/api/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ login, password })
    });

    if (response.ok) {
        const data = await response.json();
        localStorage.setItem('access_token', data.access_token);
        closeLoginModal();
        await getRequests();
    } else {
        alert('Ошибка при авторизации');
    }
}

// Регистрация
async function register() {
    const name = document.getElementById('name').value;
    const login = document.getElementById('register-login').value;
    const password = document.getElementById('register-password').value;

    if (!isPasswordStrong(password)) {
        alert('Пароль должен содержать минимум 8 символов, включая буквы и цифры');
        return;
    }

    const response = await fetch('/api/register', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name, login, password })
    });

    if (response.ok) {
        alert('Регистрация успешна');
        closeRegisterModal();
    } else {
        alert('Ошибка при регистрации');
    }
}

// Проверка сложности пароля
function isPasswordStrong(password) {
    const regex = /(?=.*\d)(?=.*[a-zA-Z]).{8,}/;
    return regex.test(password);
}

// Получение заявок
async function getRequests() {
    const accessToken = localStorage.getItem('access_token');
    if (!accessToken) return;

    const response = await fetch('/api/requests', {
        headers: {
            'Authorization': `Bearer ${accessToken}`
        }
    });

    if (response.ok) {
        const requests = await response.json();

        const tableBody = document.querySelector('#requests-table tbody');
        tableBody.innerHTML = '';

        requests.forEach(request => {
            const row = createRow(request);
            tableBody.appendChild(row);
        });
    } else {
        alert('Ошибка при получении заявок');
    }
}

// Создание строки таблицы для заявок
function createRow(request) {
    const tr = document.createElement('tr');
    tr.setAttribute('data-rowid', request.id);

    const descTd = document.createElement('td');
    descTd.textContent = request.description;
    tr.appendChild(descTd);

    const depTd = document.createElement('td');
    depTd.dataset.depid = request.idDepartment;
    depTd.textContent = request.department;
    tr.appendChild(depTd);

    const actionsTd = document.createElement('td');
    const editButton = document.createElement('button');
    editButton.textContent = 'Редактировать';
    editButton.addEventListener('click', () => editRequest(request.id));
    actionsTd.appendChild(editButton);

    const deleteButton = document.createElement('button');
    deleteButton.textContent = 'Удалить';
    deleteButton.addEventListener('click', () => deleteRequest(request.id));
    actionsTd.appendChild(deleteButton);

    tr.appendChild(actionsTd);

    return tr;
}

// Создание строки таблицы для отделов
function createDepartmentRow(department) {
    const tr = document.createElement('tr');
    tr.setAttribute('data-depid', department.id);

    const nameTd = document.createElement('td');
    nameTd.textContent = department.departmentName;
    tr.appendChild(nameTd);

    const actionsTd = document.createElement('td');
    const editButton = document.createElement('button');
    editButton.textContent = 'Редактировать';
    editButton.addEventListener('click', () => editDepartment(department.id));
    actionsTd.appendChild(editButton);

    const deleteButton = document.createElement('button');
    deleteButton.textContent = 'Удалить';
    deleteButton.addEventListener('click', () => deleteDepartment(department.id));
    actionsTd.appendChild(deleteButton);

    tr.appendChild(actionsTd);

    return tr;
}

// Создание заявки
async function createRequest() {
    const description = document.getElementById('description').value;
    const department = document.getElementById('department').value;

    const response = await fetch('/api/requests', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ description, idDepartment: department })
    });

    if (response.ok) {
        await getRequests();
        document.getElementById('description').value = '';
        document.getElementById('department').value = '';
    } else {
        alert('Ошибка при создании заявки');
    }
}

// Редактирование заявки
async function editRequest(id) {
    const response = await fetch(`/api/requests/${id}`);
    const request = await response.json();

    document.getElementById('description').value = request.description;
    document.getElementById('department').value = request.idDepartment;

    const form = document.getElementById('create-form');
    form.setAttribute('data-edit-id', id);
    form.querySelector('button').textContent = 'Обновить заявку';
}

// Обновление заявки
async function updateRequest() {
    const id = document.getElementById('create-form').getAttribute('data-edit-id');
    const description = document.getElementById('description').value;
    const department = document.getElementById('department').value;

    const response = await fetch(`/api/requests/${id}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ description, idDepartment: department })
    });

    if (response.ok) {
        await getRequests();
        document.getElementById('description').value = '';
        document.getElementById('department').value = '';
        document.getElementById('create-form').removeAttribute('data-edit-id');
        document.getElementById('create-form').querySelector('button').textContent = 'Создать заявку';
    } else {
        alert('Ошибка при обновлении заявки');
    }
}

// Удаление заявки
async function deleteRequest(id) {
    if (confirm('Вы уверены, что хотите удалить заявку?')) {
        const response = await fetch(`/api/requests/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            await getRequests();
        } else {
            alert('Ошибка при удалении заявки');
        }
    }
}

// Фильтрация по отделам
function filterTable() {
    const selectedDeptId = document.getElementById('filter-department').value;
    const tableRows = document.querySelectorAll('#requests-table tbody tr');

    tableRows.forEach((row) => {
        const departmentCell = row.cells[1];
        const deptId = departmentCell.dataset.depid;

        if (!selectedDeptId || deptId === selectedDeptId) {
            row.style.display = '';
        } else {
            row.style.display = 'none';
        }
    });
}

// Создание отдела
async function createDepartment() {
    const name = document.getElementById('department-name').value;

    const response = await fetch('/api/departments', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ departmentName: name })
    });

    if (response.ok) {
        await loadDepartments();
        document.getElementById('department-name').value = '';
    } else {
        alert('Ошибка при создании отдела');
    }
}

// Редактирование отдела
async function editDepartment(id) {
    const response = await fetch(`/api/departments/${id}`);
    const department = await response.json();

    document.getElementById('department-name').value = department.departmentName;

    const form = document.getElementById('create-department-form');
    form.setAttribute('data-edit-id', id);
    form.querySelector('button').textContent = 'Обновить отдел';
}

// Обновление отдела
async function updateDepartment() {
    const id = document.getElementById('create-department-form').getAttribute('data-edit-id');
    const name = document.getElementById('department-name').value;

    const response = await fetch(`/api/departments/${id}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ departmentName: name })
    });

    if (response.ok) {
        await loadDepartments();
        document.getElementById('department-name').value = '';
        document.getElementById('create-department-form').removeAttribute('data-edit-id');
        document.getElementById('create-department-form').querySelector('button').textContent = 'Создать отдел';
    } else {
        alert('Ошибка при обновлении отдела');
    }
}

// Удаление отдела
async function deleteDepartment(id) {
    if (confirm('Вы уверены, что хотите удалить отдел?')) {
        const response = await fetch(`/api/departments/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            await loadDepartments();
        } else {
            alert('Ошибка при удалении отдела');
        }
    }
}

// Настройка обработчиков событий
function setupEventListeners() {
    document.getElementById('login-close').addEventListener('click', closeLoginModal);
    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        await login();
    });

    document.getElementById('register-link').addEventListener('click', () => {
        closeLoginModal();
        openRegisterModal();
    });

    document.getElementById('register-close').addEventListener('click', closeRegisterModal);
    document.getElementById('register-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        await register();
    });

    document.getElementById('logout-btn').addEventListener('click', logout);

    document.getElementById('create-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = document.getElementById('create-form');
        if (form.hasAttribute('data-edit-id')) {
            await updateRequest();
        } else {
            await createRequest();
        }
    });

    document.getElementById('create-department-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const form = document.getElementById('create-department-form');
        if (form.hasAttribute('data-edit-id')) {
            await updateDepartment();
        } else {
            await createDepartment();
        }
    });

    document.getElementById('requests-tab').addEventListener('click', () => {
        document.getElementById('requests-block').classList.add('active');
        document.getElementById('departments-block').classList.remove('active');
    });

    document.getElementById('departments-tab').addEventListener('click', () => {
        document.getElementById('requests-block').classList.remove('active');
        document.getElementById('departments-block').classList.add('active');
    });

    document.getElementById('filter-department').addEventListener('change', filterTable);
}

// Выход
function logout() {
    localStorage.removeItem('access_token');
    location.reload();
}