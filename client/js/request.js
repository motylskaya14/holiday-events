const user = requireAuth();

const selectedServicesList = document.getElementById('selectedServicesList');
const requestForm = document.getElementById('requestForm');
const requestMessage = document.getElementById('requestMessage');

function getSelectedServices() {
  const selected = localStorage.getItem('selectedServices');
  return selected ? JSON.parse(selected) : [];
}

function renderSelectedServices() {
  const selectedServices = getSelectedServices();

  if (selectedServices.length === 0) {
    selectedServicesList.innerHTML = '<p class="error">Услуги не выбраны.</p>';
    return;
  }

  selectedServicesList.innerHTML = selectedServices
    .map((service) => `<p>${service.title} — ${service.price} руб.</p>`)
    .join('');
}

function validateRequestForm(data) {
  if (data.services.length === 0) {
    return 'Выберите хотя бы одну услугу';
  }

  if (!data.eventType.trim()) {
    return 'Укажите тип мероприятия';
  }

  if (!data.eventDate) {
    return 'Укажите дату мероприятия';
  }

  if (!data.guestsCount || Number(data.guestsCount) <= 0) {
    return 'Укажите корректное количество гостей';
  }

  if (!data.phone.trim()) {
    return 'Укажите контактный телефон';
  }

  return '';
}

requestForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const selectedServices = getSelectedServices();

  const requestData = {
    userId: user.id,
    eventType: document.getElementById('eventType').value,
    eventDate: document.getElementById('eventDate').value,
    guestsCount: Number(document.getElementById('guestsCount').value),
    phone: document.getElementById('phone').value,
    comment: document.getElementById('comment').value,
    services: selectedServices
  };

  const validationError = validateRequestForm(requestData);

  if (validationError) {
    requestMessage.textContent = validationError;
    requestMessage.className = 'message error';
    return;
  }

  try {
    await apiRequest('/request', {
      method: 'POST',
      body: JSON.stringify(requestData)
    });

    localStorage.removeItem('selectedServices');

    requestMessage.textContent = 'Заявка успешно отправлена';
    requestMessage.className = 'message success';

    setTimeout(() => {
      window.location.href = 'account.html';
    }, 1000);
  } catch (error) {
    requestMessage.textContent = error.message;
    requestMessage.className = 'message error';
  }
});

renderSelectedServices();