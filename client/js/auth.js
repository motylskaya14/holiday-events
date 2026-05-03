const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const loginMessage = document.getElementById('loginMessage');
const registerMessage = document.getElementById('registerMessage');

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;

  try {
    const result = await apiRequest('/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });

    saveCurrentUser(result.user, result.token);

    if (result.user.role === 'admin') {
      window.location.href = 'admin.html';
    } else {
      window.location.href = 'account.html';
    }
  } catch (error) {
    loginMessage.textContent = error.message;
    loginMessage.className = 'message error';
  }
});

registerForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const name = document.getElementById('registerName').value;
  const email = document.getElementById('registerEmail').value;
  const phone = document.getElementById('registerPhone').value;
  const password = document.getElementById('registerPassword').value;

  try {
    await apiRequest('/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, phone, password })
    });

    registerMessage.textContent = 'Регистрация выполнена. Теперь можно войти.';
    registerMessage.className = 'message success';
    registerForm.reset();
  } catch (error) {
    registerMessage.textContent = error.message;
    registerMessage.className = 'message error';
  }
});