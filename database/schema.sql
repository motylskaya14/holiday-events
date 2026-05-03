DROP TABLE IF EXISTS request_services;
DROP TABLE IF EXISTS requests;
DROP TABLE IF EXISTS services;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(30),
  role VARCHAR(20) NOT NULL DEFAULT 'customer',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT users_role_check CHECK (role IN ('customer', 'admin'))
);

CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE services (
  id SERIAL PRIMARY KEY,
  title VARCHAR(150) NOT NULL,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  description TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  image VARCHAR(255),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT services_price_check CHECK (price > 0)
);

CREATE TABLE requests (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_type VARCHAR(150) NOT NULL,
  event_date DATE NOT NULL,
  guests_count INTEGER NOT NULL,
  phone VARCHAR(30) NOT NULL,
  comment TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'новая',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT requests_guests_check CHECK (guests_count > 0),
  CONSTRAINT requests_status_check CHECK (
    status IN ('новая', 'в обработке', 'выполнена', 'отклонена')
  )
);

CREATE TABLE request_services (
  request_id INTEGER NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  service_id INTEGER NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  PRIMARY KEY (request_id, service_id)
);