require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');

const app = express();

const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'holiday_events_secret_key';

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD
});

app.use(cors());
app.use(express.json());

app.use(express.static(path.join(__dirname, '..', 'client')));

function createToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role
    },
    JWT_SECRET,
    {
      expiresIn: '2h'
    }
  );
}

function mapService(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    description: row.description,
    price: Number(row.price),
    image: row.image
  };
}

async function checkDatabaseConnection() {
  try {
    await pool.query('SELECT NOW()');
    console.log('Подключение к PostgreSQL выполнено успешно');
  } catch (error) {
    console.error('Ошибка подключения к PostgreSQL:', error.message);
  }
}

// Регистрация пользователя
app.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'Заполните имя, email и пароль'
      });
    }

    const existingUserResult = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existingUserResult.rows.length > 0) {
      return res.status(400).json({
        message: 'Пользователь с таким email уже существует'
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `
        INSERT INTO users (name, email, password_hash, phone, role)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, name, email, role
      `,
      [name, email, passwordHash, phone || '', 'customer']
    );

    const user = result.rows[0];

    return res.status(201).json({
      message: 'Регистрация выполнена успешно',
      user
    });
  } catch (error) {
    console.error('Ошибка регистрации:', error);
    return res.status(500).json({
      message: 'Ошибка сервера при регистрации'
    });
  }
});

// Авторизация пользователя или администратора
app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: 'Введите email и пароль'
      });
    }

    const result = await pool.query(
      `
        SELECT id, name, email, password_hash, role
        FROM users
        WHERE email = $1
      `,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        message: 'Неверный email или пароль'
      });
    }

    const user = result.rows[0];
    const passwordIsValid = await bcrypt.compare(password, user.password_hash);

    if (!passwordIsValid) {
      return res.status(401).json({
        message: 'Неверный email или пароль'
      });
    }

    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role
    };

    return res.json({
      message: 'Авторизация выполнена успешно',
      token: createToken(safeUser),
      user: safeUser
    });
  } catch (error) {
    console.error('Ошибка авторизации:', error);
    return res.status(500).json({
      message: 'Ошибка сервера при авторизации'
    });
  }
});

// Получение каталога услуг
app.get('/services', async (req, res) => {
  try {
    const result = await pool.query(
      `
        SELECT
          services.id,
          services.title,
          categories.name AS category,
          services.description,
          services.price,
          services.image
        FROM services
        JOIN categories ON services.category_id = categories.id
        ORDER BY services.id
      `
    );

    return res.json(result.rows.map(mapService));
  } catch (error) {
    console.error('Ошибка получения услуг:', error);
    return res.status(500).json({
      message: 'Ошибка сервера при получении услуг'
    });
  }
});

// Получение категорий
app.get('/categories', async (req, res) => {
  try {
    const result = await pool.query(
      `
        SELECT id, name
        FROM categories
        ORDER BY id
      `
    );

    return res.json(result.rows);
  } catch (error) {
    console.error('Ошибка получения категорий:', error);
    return res.status(500).json({
      message: 'Ошибка сервера при получении категорий'
    });
  }
});

// Создание заявки пользователем
app.post('/request', async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      userId,
      eventType,
      eventDate,
      guestsCount,
      phone,
      comment,
      services: selectedServices
    } = req.body;

    if (!userId || !eventType || !eventDate || !guestsCount || !phone) {
      return res.status(400).json({
        message: 'Заполните обязательные поля заявки'
      });
    }

    if (!selectedServices || selectedServices.length === 0) {
      return res.status(400).json({
        message: 'Выберите хотя бы одну услугу'
      });
    }

    const serviceIds = selectedServices
      .map((service) => Number(service.id))
      .filter((id) => Number.isInteger(id));

    if (serviceIds.length === 0) {
      return res.status(400).json({
        message: 'Некорректный список услуг'
      });
    }

    await client.query('BEGIN');

    const requestResult = await client.query(
      `
        INSERT INTO requests (
          user_id,
          event_type,
          event_date,
          guests_count,
          phone,
          comment,
          status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING
          id,
          user_id AS "userId",
          event_type AS "eventType",
          event_date AS "eventDate",
          guests_count AS "guestsCount",
          phone,
          comment,
          status,
          created_at AS "createdAt"
      `,
      [
        Number(userId),
        eventType,
        eventDate,
        Number(guestsCount),
        phone,
        comment || '',
        'новая'
      ]
    );

    const newRequest = requestResult.rows[0];

    for (const serviceId of serviceIds) {
      await client.query(
        `
          INSERT INTO request_services (request_id, service_id)
          VALUES ($1, $2)
        `,
        [newRequest.id, serviceId]
      );
    }

    await client.query('COMMIT');

    return res.status(201).json({
      message: 'Заявка успешно создана',
      request: newRequest
    });
  } catch (error) {
    await client.query('ROLLBACK');

    console.error('Ошибка создания заявки:', error);

    return res.status(500).json({
      message: 'Ошибка сервера при создании заявки'
    });
  } finally {
    client.release();
  }
});

// Получение заявок текущего пользователя
app.get('/my-requests', async (req, res) => {
  try {
    const userId = Number(req.query.userId);

    if (!userId) {
      return res.status(400).json({
        message: 'Не указан идентификатор пользователя'
      });
    }

    const result = await pool.query(
      `
        SELECT
          requests.id,
          requests.event_type AS "eventType",
          TO_CHAR(requests.event_date, 'YYYY-MM-DD') AS "eventDate",
          requests.guests_count AS "guestsCount",
          requests.phone,
          requests.comment,
          requests.status,
          requests.created_at AS "createdAt",
          COALESCE(
            JSON_AGG(
              JSON_BUILD_OBJECT(
                'id', services.id,
                'title', services.title,
                'price', services.price
              )
            ) FILTER (WHERE services.id IS NOT NULL),
            '[]'
          ) AS services
        FROM requests
        LEFT JOIN request_services ON requests.id = request_services.request_id
        LEFT JOIN services ON request_services.service_id = services.id
        WHERE requests.user_id = $1
        GROUP BY requests.id
        ORDER BY requests.id DESC
      `,
      [userId]
    );

    return res.json(result.rows);
  } catch (error) {
    console.error('Ошибка получения заявок пользователя:', error);
    return res.status(500).json({
      message: 'Ошибка сервера при получении заявок'
    });
  }
});

// Получение всех заявок для администратора
app.get('/admin/requests', async (req, res) => {
  try {
    const result = await pool.query(
      `
        SELECT
          requests.id,
          users.name AS "userName",
          requests.event_type AS "eventType",
          TO_CHAR(requests.event_date, 'YYYY-MM-DD') AS "eventDate",
          requests.guests_count AS "guestsCount",
          requests.phone,
          requests.comment,
          requests.status,
          requests.created_at AS "createdAt",
          COALESCE(
            JSON_AGG(
              JSON_BUILD_OBJECT(
                'id', services.id,
                'title', services.title,
                'price', services.price
              )
            ) FILTER (WHERE services.id IS NOT NULL),
            '[]'
          ) AS services
        FROM requests
        JOIN users ON requests.user_id = users.id
        LEFT JOIN request_services ON requests.id = request_services.request_id
        LEFT JOIN services ON request_services.service_id = services.id
        GROUP BY requests.id, users.name
        ORDER BY requests.id DESC
      `
    );

    return res.json(result.rows);
  } catch (error) {
    console.error('Ошибка получения заявок администратора:', error);
    return res.status(500).json({
      message: 'Ошибка сервера при получении заявок'
    });
  }
});

// Получение списка пользователей для администратора
app.get('/admin/users', async (req, res) => {
  try {
    const result = await pool.query(
      `
        SELECT id, name, email, role
        FROM users
        ORDER BY id
      `
    );

    return res.json(result.rows);
  } catch (error) {
    console.error('Ошибка получения пользователей:', error);
    return res.status(500).json({
      message: 'Ошибка сервера при получении пользователей'
    });
  }
});

// Изменение статуса заявки администратором
app.put('/request/status', async (req, res) => {
  try {
    const { requestId, status } = req.body;

    const allowedStatuses = ['новая', 'в обработке', 'выполнена', 'отклонена'];

    if (!requestId || !status) {
      return res.status(400).json({
        message: 'Не указан идентификатор заявки или новый статус'
      });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: 'Недопустимый статус заявки'
      });
    }

    const result = await pool.query(
      `
        UPDATE requests
        SET status = $1
        WHERE id = $2
        RETURNING
          id,
          event_type AS "eventType",
          TO_CHAR(event_date, 'YYYY-MM-DD') AS "eventDate",
          guests_count AS "guestsCount",
          phone,
          comment,
          status
      `,
      [status, Number(requestId)]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Заявка не найдена'
      });
    }

    return res.json({
      message: 'Статус заявки обновлён',
      request: result.rows[0]
    });
  } catch (error) {
    console.error('Ошибка изменения статуса:', error);
    return res.status(500).json({
      message: 'Ошибка сервера при изменении статуса заявки'
    });
  }
});

// Добавление услуги
app.post('/admin/services', async (req, res) => {
  try {
    const { title, category, description, price, image } = req.body;

    if (!title || !category || !description || !price) {
      return res.status(400).json({
        message: 'Заполните название, категорию, описание и стоимость услуги'
      });
    }

    const categoryResult = await pool.query(
      'SELECT id FROM categories WHERE name = $1',
      [category]
    );

    if (categoryResult.rows.length === 0) {
      return res.status(400).json({
        message: 'Выбранная категория не существует'
      });
    }

    const categoryId = categoryResult.rows[0].id;

    const result = await pool.query(
      `
        INSERT INTO services (title, category_id, description, price, image)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, title, description, price, image
      `,
      [
        title,
        categoryId,
        description,
        Number(price),
        image || 'images/services/decorator.jpg'
      ]
    );

    return res.status(201).json({
      message: 'Услуга добавлена',
      service: {
        ...result.rows[0],
        category,
        price: Number(result.rows[0].price)
      }
    });
  } catch (error) {
    console.error('Ошибка добавления услуги:', error);
    return res.status(500).json({
      message: 'Ошибка сервера при добавлении услуги'
    });
  }
});

// Редактирование услуги
app.put('/admin/services/:id', async (req, res) => {
  try {
    const serviceId = Number(req.params.id);
    const { title, category, description, price, image } = req.body;

    if (!title || !category || !description || !price) {
      return res.status(400).json({
        message: 'Заполните название, категорию, описание и стоимость услуги'
      });
    }

    const categoryResult = await pool.query(
      'SELECT id FROM categories WHERE name = $1',
      [category]
    );

    if (categoryResult.rows.length === 0) {
      return res.status(400).json({
        message: 'Выбранная категория не существует'
      });
    }

    const categoryId = categoryResult.rows[0].id;

    const result = await pool.query(
      `
        UPDATE services
        SET
          title = $1,
          category_id = $2,
          description = $3,
          price = $4,
          image = $5
        WHERE id = $6
        RETURNING id, title, description, price, image
      `,
      [
        title,
        categoryId,
        description,
        Number(price),
        image || 'images/services/decorator.jpg',
        serviceId
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Услуга не найдена'
      });
    }

    return res.json({
      message: 'Услуга обновлена',
      service: {
        ...result.rows[0],
        category,
        price: Number(result.rows[0].price)
      }
    });
  } catch (error) {
    console.error('Ошибка редактирования услуги:', error);
    return res.status(500).json({
      message: 'Ошибка сервера при редактировании услуги'
    });
  }
});

// Удаление услуги
app.delete('/admin/services/:id', async (req, res) => {
  try {
    const serviceId = Number(req.params.id);

    const linkedRequests = await pool.query(
      `
        SELECT request_id
        FROM request_services
        WHERE service_id = $1
        LIMIT 1
      `,
      [serviceId]
    );

    if (linkedRequests.rows.length > 0) {
      return res.status(400).json({
        message: 'Нельзя удалить услугу, которая уже используется в заявках'
      });
    }

    const result = await pool.query(
      `
        DELETE FROM services
        WHERE id = $1
        RETURNING id
      `,
      [serviceId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Услуга не найдена'
      });
    }

    return res.json({
      message: 'Услуга удалена'
    });
  } catch (error) {
    console.error('Ошибка удаления услуги:', error);
    return res.status(500).json({
      message: 'Ошибка сервера при удалении услуги'
    });
  }
});

// Добавление категории
app.post('/admin/categories', async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: 'Введите название категории'
      });
    }

    const normalizedName = name.trim();

    const result = await pool.query(
      `
        INSERT INTO categories (name)
        VALUES ($1)
        RETURNING id, name
      `,
      [normalizedName]
    );

    return res.status(201).json({
      message: 'Категория добавлена',
      category: result.rows[0]
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({
        message: 'Такая категория уже существует'
      });
    }

    console.error('Ошибка добавления категории:', error);
    return res.status(500).json({
      message: 'Ошибка сервера при добавлении категории'
    });
  }
});

// Редактирование категории
app.put('/admin/categories/:id', async (req, res) => {
  try {
    const categoryId = Number(req.params.id);
    const { name } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: 'Введите название категории'
      });
    }

    const result = await pool.query(
      `
        UPDATE categories
        SET name = $1
        WHERE id = $2
        RETURNING id, name
      `,
      [name.trim(), categoryId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Категория не найдена'
      });
    }

    return res.json({
      message: 'Категория обновлена',
      category: result.rows[0]
    });
  } catch (error) {
    if (error.code === '23505') {
      return res.status(400).json({
        message: 'Категория с таким названием уже существует'
      });
    }

    console.error('Ошибка редактирования категории:', error);
    return res.status(500).json({
      message: 'Ошибка сервера при редактировании категории'
    });
  }
});

// Удаление категории
app.delete('/admin/categories/:id', async (req, res) => {
  try {
    const categoryId = Number(req.params.id);

    const linkedServices = await pool.query(
      `
        SELECT id
        FROM services
        WHERE category_id = $1
        LIMIT 1
      `,
      [categoryId]
    );

    if (linkedServices.rows.length > 0) {
      return res.status(400).json({
        message: 'Нельзя удалить категорию, к которой привязаны услуги'
      });
    }

    const result = await pool.query(
      `
        DELETE FROM categories
        WHERE id = $1
        RETURNING id
      `,
      [categoryId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: 'Категория не найдена'
      });
    }

    return res.json({
      message: 'Категория удалена'
    });
  } catch (error) {
    console.error('Ошибка удаления категории:', error);
    return res.status(500).json({
      message: 'Ошибка сервера при удалении категории'
    });
  }
});

app.use((req, res) => {
  res.sendFile(path.join(__dirname, '..', 'client', 'index.html'));
});

app.listen(PORT, '0.0.0.0', async () => {
  console.log(`Сервер запущен на порту ${PORT}`);
  await checkDatabaseConnection();
});