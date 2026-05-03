let services = [];
let activeCategory = 'Все';

const servicesList = document.getElementById('servicesList');
const categoryFilters = document.getElementById('categoryFilters');
const searchInput = document.getElementById('searchInput');
const selectedInfo = document.getElementById('selectedInfo');

function getSelectedServices() {
  const selected = localStorage.getItem('selectedServices');
  return selected ? JSON.parse(selected) : [];
}

function saveSelectedServices(selectedServices) {
  localStorage.setItem('selectedServices', JSON.stringify(selectedServices));
  updateSelectedInfo();
}

function updateSelectedInfo() {
  const selectedServices = getSelectedServices();
  selectedInfo.textContent = `Выбрано услуг: ${selectedServices.length}`;
}

function renderCategories() {
  const categories = ['Все', ...new Set(services.map((service) => service.category))];

  categoryFilters.innerHTML = '';

  categories.forEach((category) => {
    const button = document.createElement('button');
    button.textContent = category;
    button.className = category === activeCategory
      ? 'filter-button active'
      : 'filter-button';

    button.addEventListener('click', () => {
      activeCategory = category;
      renderCategories();
      renderServices();
    });

    categoryFilters.appendChild(button);
  });
}

function renderServices() {
  const searchText = searchInput.value.toLowerCase();

  const filteredServices = services.filter((service) => {
    const matchesCategory =
      activeCategory === 'Все' || service.category === activeCategory;

    const matchesSearch =
      service.title.toLowerCase().includes(searchText) ||
      service.description.toLowerCase().includes(searchText);

    return matchesCategory && matchesSearch;
  });

  servicesList.innerHTML = '';

  if (filteredServices.length === 0) {
    servicesList.innerHTML = '<p>Услуги не найдены.</p>';
    return;
  }

  filteredServices.forEach((service) => {
    const card = document.createElement('div');
    card.className = 'card service-card';

    card.style.display = 'flex';
    card.style.flexDirection = 'column';
    card.style.height = '100%';
    card.style.minHeight = '520px';
    card.style.padding = '0';
    card.style.overflow = 'hidden';

    card.innerHTML = `
      <div
        class="service-image-wrap"
        style="
          height: 155px;
          flex-shrink: 0;
          overflow: hidden;
          background: #fffaf4;
        "
      >
        <img
          class="service-image"
          src="${service.image}"
          alt="${service.title}"
          style="
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
          "
        >
      </div>

      <div
        class="service-content"
        style="
          display: flex;
          flex-direction: column;
          flex-grow: 1;
          padding: 22px;
        "
      >
        <div
          class="service-top"
          style="
            flex-grow: 1;
          "
        >
          <span class="badge-gold">${service.category}</span>

          <h3
            style="
              min-height: 58px;
              margin-top: 12px;
              margin-bottom: 12px;
            "
          >
            ${service.title}
          </h3>

          <p
            class="service-description"
            style="
              min-height: 78px;
              margin-bottom: 18px;
            "
          >
            ${service.description}
          </p>
        </div>

        <div
          class="service-bottom"
          style="
            margin-top: auto;
          "
        >
          <p
            class="card-price"
            style="
              margin: 0 0 16px 0;
            "
          >
            ${Number(service.price).toLocaleString('ru-RU')} руб.
          </p>

          <button
            data-id="${service.id}"
            style="
              width: 100%;
            "
          >
            Выбрать услугу
          </button>
        </div>
      </div>
    `;

    card.querySelector('button').addEventListener('click', () => {
      const selectedServices = getSelectedServices();

      const alreadySelected = selectedServices.some(
        (item) => item.id === service.id
      );

      if (!alreadySelected) {
        selectedServices.push(service);
        saveSelectedServices(selectedServices);
      }
    });

    servicesList.appendChild(card);
  });
}

async function loadServices() {
  try {
    services = await apiRequest('/services');
    renderCategories();
    renderServices();
    updateSelectedInfo();
  } catch (error) {
    servicesList.innerHTML = `<p class="error">${error.message}</p>`;
  }
}

searchInput.addEventListener('input', renderServices);

loadServices();