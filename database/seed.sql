INSERT INTO users (name, email, password_hash, phone, role)
VALUES
  (
    'Администратор',
    'admin@example.com',
    '$2b$10$4AQMiqN5BmlKvxEfPCQeWOYm8Xkxofq1G7j7LfFQgYga9F6Skk0eC',
    '',
    'admin'
  ),
  (
    'Анна Иванова',
    'user@example.com',
    '$2b$10$4AQMiqN5BmlKvxEfPCQeWOYm8Xkxofq1G7j7LfFQgYga9F6Skk0eC',
    '+7 (900) 000-00-00',
    'customer'
  );

INSERT INTO categories (name)
VALUES
  ('Ведущий'),
  ('Фотограф'),
  ('Видеограф'),
  ('Декор'),
  ('Кейтеринг'),
  ('Музыка'),
  ('Оборудование');

INSERT INTO services (title, category_id, description, price, image)
VALUES
  (
    'Ведущий мероприятия',
    (SELECT id FROM categories WHERE name = 'Ведущий'),
    'Проведение праздничного мероприятия, конкурсов и интерактивов.',
    15000,
    'images/services/host.jpg'
  ),
  (
    'Фотограф',
    (SELECT id FROM categories WHERE name = 'Фотограф'),
    'Фотосъёмка мероприятия и обработка фотографий.',
    12000,
    'images/services/photographer.jpg'
  ),
  (
    'Видеограф',
    (SELECT id FROM categories WHERE name = 'Видеограф'),
    'Видеосъёмка мероприятия и монтаж итогового ролика.',
    18000,
    'images/services/videographer.jpg'
  ),
  (
    'Декоратор',
    (SELECT id FROM categories WHERE name = 'Декор'),
    'Оформление зала, фотозоны и праздничного пространства.',
    10000,
    'images/services/decorator.jpg'
  ),
  (
    'Кейтеринг',
    (SELECT id FROM categories WHERE name = 'Кейтеринг'),
    'Организация питания и обслуживание гостей.',
    25000,
    'images/services/catering.jpg'
  ),
  (
    'Музыкальное сопровождение',
    (SELECT id FROM categories WHERE name = 'Музыка'),
    'Подбор музыки и сопровождение мероприятия.',
    9000,
    'images/services/music.jpg'
  ),
  (
    'Аренда оборудования',
    (SELECT id FROM categories WHERE name = 'Оборудование'),
    'Аренда звукового, светового и презентационного оборудования.',
    14000,
    'images/services/equipment.jpg'
  );