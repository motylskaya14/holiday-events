const adminUser = requireAuth();

if (adminUser && adminUser.role !== 'admin') {
  window.location.href = 'account.html';
}

const menuLinks = document.querySelectorAll('.admin-menu');
const adminSections = document.querySelectorAll('.admin-section');

const adminRequestsList = document.getElementById('adminRequestsList');
const adminServicesList = document.getElementById('adminServicesList');
const adminCategoriesList = document.getElementById('adminCategoriesList');
const adminUsersList = document.getElementById('adminUsersList');

const statusFilter = document.getElementById('statusFilter');

const serviceForm = document.getElementById('serviceForm');
const serviceId = document.getElementById('serviceId');
const serviceTitle = document.getElementById('serviceTitle');
const serviceCategory = document.getElementById('serviceCategory');
const serviceDescription = document.getElementById('serviceDescription');
const servicePrice = document.getElementById('servicePrice');
const serviceImage = document.getElementById('serviceImage');
const serviceSubmitButton = document.getElementById('serviceSubmitButton');
const serviceCancelButton = document.getElementById('serviceCancelButton');
const serviceMessage = document.getElementById('serviceMessage');

const categoryForm = document.getElementById('categoryForm');
const categoryId = document.getElementById('categoryId');
const categoryName = document.getElementById('categoryName');
const categorySubmitButton = document.getElementById('categorySubmitButton');
const categoryCancelButton = document.getElementById('categoryCancelButton');
const categoryMessage = document.getElementById('categoryMessage');

let allRequests = [];
let allServices = [];
let allCategories = [];
let allUsers = [];

function getStatusClass(status) {
  if (status === 'новая') {
    return 'status status-new';
  }

  if (status === 'в обработке') {
    return 'status status-progress';
  }

  if (status === 'выполнена') {
    return 'status status-done';
  }

  if (status === 'отклонена') {
    return 'status status-cancel';
  }

  return 'status';
}

function showMessage(element, text, type) {
  element.textContent = text;
  element.className = `message ${type}`;
}

function clearMessage(element) {
  element.textContent = '';
  element.className = 'message';
}

function switchAdminSection(sectionName) {
  menuLinks.forEach((link) => {
    if (link.dataset.section === sectionName) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  adminSections.forEach((section) => {
    if (section.id === `section-${sectionName}`) {
      section.classList.add('active');
      section.style.display = 'block';
    } else {
      section.classList.remove('active');
      section.style.display = 'none';
    }
  });
}

menuLinks.forEach((link) => {
  link.addEventListener('click', (event) => {
    event.preventDefault();
    switchAdminSection(link.dataset.section);
  });
});

function renderAdminRequests() {
  const selectedStatus = statusFilter.value;

  const filteredRequests = selectedStatus === 'Все'
    ? allRequests
    : allRequests.filter((request) => request.status === selectedStatus);

  if (filteredRequests.length === 0) {
    adminRequestsList.innerHTML = '<p>Заявки не найдены.</p>';
    return;
  }

  adminRequestsList.innerHTML = `
    <table class="table">
      <thead>
        <tr>
          <th>ID</th>
          <th>Пользователь</th>
          <th>Тип мероприятия</th>
          <th>Дата</th>
          <th>Гостей</th>
          <th>Статус</th>
          <th>Изменить статус</th>
        </tr>
      </thead>
      <tbody>
        ${filteredRequests.map((request) => `
          <tr>
            <td>${request.id}</td>
            <td>${request.userName}</td>
            <td>${request.eventType}</td>
            <td>${request.eventDate}</td>
            <td>${request.guestsCount}</td>
            <td><span class="${getStatusClass(request.status)}">${request.status}</span></td>
            <td>
              <select data-id="${request.id}">
                <option value="новая" ${request.status === 'новая' ? 'selected' : ''}>новая</option>
                <option value="в обработке" ${request.status === 'в обработке' ? 'selected' : ''}>в обработке</option>
                <option value="выполнена" ${request.status === 'выполнена' ? 'selected' : ''}>выполнена</option>
                <option value="отклонена" ${request.status === 'отклонена' ? 'selected' : ''}>отклонена</option>
              </select>
              <button data-save-id="${request.id}">Сохранить</button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;

  document.querySelectorAll('[data-save-id]').forEach((button) => {
    button.addEventListener('click', async () => {
      const requestId = Number(button.dataset.saveId);
      const select = document.querySelector(`select[data-id="${requestId}"]`);

      await updateRequestStatus(requestId, select.value);
    });
  });
}

function renderCategorySelect() {
  serviceCategory.innerHTML = allCategories
    .map((category) => `
      <option value="${category.name}">${category.name}</option>
    `)
    .join('');
}

function renderServices() {
  if (allServices.length === 0) {
    adminServicesList.innerHTML = '<p>Услуги не найдены.</p>';
    return;
  }

  adminServicesList.innerHTML = `
    <table class="table">
      <thead>
        <tr>
          <th>ID</th>
          <th>Изображение</th>
          <th>Название</th>
          <th>Категория</th>
          <th>Описание</th>
          <th>Стоимость</th>
          <th>Действия</th>
        </tr>
      </thead>
      <tbody>
        ${allServices.map((service) => `
          <tr>
            <td>${service.id}</td>
            <td>
              <img
                src="${service.image}"
                alt="${service.title}"
                style="width: 90px; height: 60px; object-fit: cover; border-radius: 10px;"
              >
            </td>
            <td>${service.title}</td>
            <td>${service.category}</td>
            <td>${service.description}</td>
            <td>${Number(service.price).toLocaleString('ru-RU')} руб.</td>
            <td>
              <button data-edit-service="${service.id}">Редактировать</button>
              <button data-delete-service="${service.id}">Удалить</button>
            </td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;

  document.querySelectorAll('[data-edit-service]').forEach((button) => {
    button.addEventListener('click', () => {
      const id = Number(button.dataset.editService);
      const service = allServices.find((item) => item.id === id);

      if (!service) {
        return;
      }

      serviceId.value = service.id;
      serviceTitle.value = service.title;
      serviceCategory.value = service.category;
      serviceDescription.value = service.description;
      servicePrice.value = service.price;
      serviceImage.value = service.image;

      serviceSubmitButton.textContent = 'Сохранить изменения';
      clearMessage(serviceMessage);
      switchAdminSection('services');
    });
  });

  document.querySelectorAll('[data-delete-service]').forEach((button) => {
    button.addEventListener('click', async () => {
      const id = Number(button.dataset.deleteService);
      const confirmed = confirm('Удалить выбранную услугу?');

      if (!confirmed) {
        return;
      }

      await deleteService(id);
    });
  });
}

function renderCategories() {
  if (allCategories.length === 0) {
    adminCategoriesList.innerHTML = '<p>Категории не найдены.</p>';
    return;
  }

  adminCategoriesList.innerHTML = `
    <table class="table">
      <thead>
        <tr>
          <th>ID</th>
          <th>Название категории</th>
          <th>Количество услуг</th>
          <th>Действия</th>
        </tr>
      </thead>
      <tbody>
        ${allCategories.map((category) => {
          const count = allServices.filter(
            (service) => service.category === category.name
          ).length;

          return `
            <tr>
              <td>${category.id}</td>
              <td>${category.name}</td>
              <td>${count}</td>
              <td>
                <button data-edit-category="${category.id}">Редактировать</button>
                <button data-delete-category="${category.id}">Удалить</button>
              </td>
            </tr>
          `;
        }).join('')}
      </tbody>
    </table>
  `;

  document.querySelectorAll('[data-edit-category]').forEach((button) => {
    button.addEventListener('click', () => {
      const id = Number(button.dataset.editCategory);
      const category = allCategories.find((item) => item.id === id);

      if (!category) {
        return;
      }

      categoryId.value = category.id;
      categoryName.value = category.name;
      categorySubmitButton.textContent = 'Сохранить изменения';
      clearMessage(categoryMessage);
      switchAdminSection('categories');
    });
  });

  document.querySelectorAll('[data-delete-category]').forEach((button) => {
    button.addEventListener('click', async () => {
      const id = Number(button.dataset.deleteCategory);
      const confirmed = confirm(
        'Удалить выбранную категорию? Категорию нельзя удалить, если к ней привязаны услуги.'
      );

      if (!confirmed) {
        return;
      }

      await deleteCategory(id);
    });
  });
}

function renderUsers() {
  if (allUsers.length === 0) {
    adminUsersList.innerHTML = '<p>Пользователи не найдены.</p>';
    return;
  }

  adminUsersList.innerHTML = `
    <table class="table">
      <thead>
        <tr>
          <th>ID</th>
          <th>Имя</th>
          <th>Email</th>
          <th>Роль</th>
        </tr>
      </thead>
      <tbody>
        ${allUsers.map((user) => `
          <tr>
            <td>${user.id}</td>
            <td>${user.name}</td>
            <td>${user.email}</td>
            <td>${user.role === 'admin' ? 'администратор' : 'заказчик'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  `;
}

function resetServiceForm() {
  serviceForm.reset();
  serviceId.value = '';
  serviceImage.value = 'images/services/decorator.jpg';
  serviceSubmitButton.textContent = 'Добавить услугу';
  clearMessage(serviceMessage);
}

function resetCategoryForm() {
  categoryForm.reset();
  categoryId.value = '';
  categorySubmitButton.textContent = 'Добавить категорию';
  clearMessage(categoryMessage);
}

async function loadAdminRequests() {
  try {
    allRequests = await apiRequest('/admin/requests');
    renderAdminRequests();
  } catch (error) {
    adminRequestsList.innerHTML = `<p class="error">${error.message}</p>`;
  }
}

async function loadCategories() {
  try {
    allCategories = await apiRequest('/categories');
    renderCategorySelect();
    renderCategories();
  } catch (error) {
    adminCategoriesList.innerHTML = `<p class="error">${error.message}</p>`;
  }
}

async function loadServices() {
  try {
    allServices = await apiRequest('/services');
    renderServices();
    renderCategories();
  } catch (error) {
    adminServicesList.innerHTML = `<p class="error">${error.message}</p>`;
  }
}

async function loadUsers() {
  try {
    allUsers = await apiRequest('/admin/users');
    renderUsers();
  } catch (error) {
    adminUsersList.innerHTML = `<p class="error">${error.message}</p>`;
  }
}

async function updateRequestStatus(requestId, status) {
  try {
    await apiRequest('/request/status', {
      method: 'PUT',
      body: JSON.stringify({ requestId, status })
    });

    await loadAdminRequests();
  } catch (error) {
    alert(error.message);
  }
}

async function saveService(event) {
  event.preventDefault();

  const data = {
    title: serviceTitle.value.trim(),
    category: serviceCategory.value,
    description: serviceDescription.value.trim(),
    price: Number(servicePrice.value),
    image: serviceImage.value.trim()
  };

  if (!data.title || !data.category || !data.description || !data.price) {
    showMessage(serviceMessage, 'Заполните все обязательные поля услуги', 'error');
    return;
  }

  try {
    if (serviceId.value) {
      await apiRequest(`/admin/services/${serviceId.value}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      });

      showMessage(serviceMessage, 'Услуга успешно обновлена', 'success');
    } else {
      await apiRequest('/admin/services', {
        method: 'POST',
        body: JSON.stringify(data)
      });

      showMessage(serviceMessage, 'Услуга успешно добавлена', 'success');
    }

    resetServiceForm();
    await loadServices();
  } catch (error) {
    showMessage(serviceMessage, error.message, 'error');
  }
}

async function deleteService(id) {
  try {
    await apiRequest(`/admin/services/${id}`, {
      method: 'DELETE'
    });

    await loadServices();
  } catch (error) {
    alert(error.message);
  }
}

async function saveCategory(event) {
  event.preventDefault();

  const data = {
    name: categoryName.value.trim()
  };

  if (!data.name) {
    showMessage(categoryMessage, 'Введите название категории', 'error');
    return;
  }

  try {
    if (categoryId.value) {
      await apiRequest(`/admin/categories/${categoryId.value}`, {
        method: 'PUT',
        body: JSON.stringify(data)
      });

      showMessage(categoryMessage, 'Категория успешно обновлена', 'success');
    } else {
      await apiRequest('/admin/categories', {
        method: 'POST',
        body: JSON.stringify(data)
      });

      showMessage(categoryMessage, 'Категория успешно добавлена', 'success');
    }

    resetCategoryForm();
    await loadCategories();
    await loadServices();
  } catch (error) {
    showMessage(categoryMessage, error.message, 'error');
  }
}

async function deleteCategory(id) {
  try {
    await apiRequest(`/admin/categories/${id}`, {
      method: 'DELETE'
    });

    await loadCategories();
    await loadServices();
  } catch (error) {
    alert(error.message);
  }
}

statusFilter.addEventListener('change', renderAdminRequests);
serviceForm.addEventListener('submit', saveService);
serviceCancelButton.addEventListener('click', resetServiceForm);
categoryForm.addEventListener('submit', saveCategory);
categoryCancelButton.addEventListener('click', resetCategoryForm);

async function initAdminPage() {
  await loadCategories();
  await loadServices();
  await loadAdminRequests();
  await loadUsers();

  resetServiceForm();
  resetCategoryForm();
  switchAdminSection('requests');
}

initAdminPage();