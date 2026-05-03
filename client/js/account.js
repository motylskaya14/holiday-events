const currentUser = requireAuth();

const userInfo = document.getElementById('userInfo');
const requestsList = document.getElementById('requestsList');

userInfo.innerHTML = `
  <p><strong>Имя:</strong> ${currentUser.name}</p>
  <p><strong>Email:</strong> ${currentUser.email}</p>
  <p><strong>Роль:</strong> ${currentUser.role}</p>
`;

async function loadUserRequests() {
  try {
    const requests = await apiRequest(`/my-requests?userId=${currentUser.id}`);

    if (requests.length === 0) {
      requestsList.innerHTML = '<p>Заявки пока не созданы.</p>';
      return;
    }

    requestsList.innerHTML = `
      <table class="table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Тип мероприятия</th>
            <th>Дата</th>
            <th>Гостей</th>
            <th>Статус</th>
          </tr>
        </thead>
        <tbody>
          ${requests.map((request) => `
            <tr>
              <td>${request.id}</td>
              <td>${request.eventType}</td>
              <td>${request.eventDate}</td>
              <td>${request.guestsCount}</td>
              <td>${request.status}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  } catch (error) {
    requestsList.innerHTML = `<p class="error">${error.message}</p>`;
  }
}

loadUserRequests();