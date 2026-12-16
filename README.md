# ПрофиЛизинг — сайт лизинговой компании

Веб-приложение для лизинга строительного и промышленного оборудования. Клиенты могут выбирать товары, оформлять договоры лизинга, вносить платежи, запрашивать продление, возврат или выкуп. Администратор управляет договорами, товарами и запросами.

Опубликованный сайт: https://profleasing.great-site.net/ (бесплатный хостинг InfinityFree, PHP 8.4, MySQL).

## Функциональные возможности

### Для клиентов
- Регистрация и авторизация.
- Просмотр каталога с фильтрацией по цене и сроку.
- Калькулятор лизинга на странице товара (расчёт ежемесячного платежа с учётом аванса и остаточной стоимости).
- Добавление товаров в корзину с выбором срока.
- Оформление договора лизинга (заявка).
- Личный кабинет с историей договоров, запросами и платежами.
- Возможность продлить, вернуть или выкупить оборудование.
- Оплата ежемесячных платежей (демо-режим).

### Для администратора
- Встроенная админ-панель (доступна по хэшу `#/admin`).
- Просмотр и изменение статусов договоров (новая → одобрена → активен → возвращён/выкуплен).
- Управление товарами (CRUD): добавление, редактирование, удаление с загрузкой изображений.
- Просмотр запросов клиентов (продление, возврат, выкуп) с возможностью одобрения/отклонения.
- Просмотр платежей по каждому договору.

## Технологический стек

- **Frontend**: HTML5, CSS3, JavaScript (ES6+), SPA на нативном JS (хэш-роутинг).
- **Backend**: PHP (без фреймворков), MySQL 5.7+.
- **Сервер**: Apache.
- **Стили**: адаптивная вёрстка, CSS Grid, Flexbox, медиа-запросы.
- **Коммуникация**: REST-like API (JSON), fetch с credentials.

## Установка и запуск

### Требования
- Веб-сервер (Apache / Nginx + PHP)
- PHP версии 7.4 или выше
- MySQL 5.7 или выше
- Расширения PHP: PDO, mysqli, json, session, fileinfo (для загрузки изображений)

### Пошаговая инструкция

1. **Склонируйте репозиторий** в корневую папку вашего веб-сервера (например, `sites/leasing/`).

2. **Настройте базу данных**:
   - Откройте phpMyAdmin или консоль MySQL.
   - Выполните готовый скрипт `db.sql` из корня проекта (или скрипт, приведённый ниже). Он создаст базу `leasing_db` и все таблицы с префиксом `leasing_`.

   ```sql
   CREATE DATABASE IF NOT EXISTS leasing_db 
    CHARACTER SET utf8mb4 
    COLLATE utf8mb4_unicode_ci;
    
    USE leasing_db;
    
    CREATE TABLE IF NOT EXISTS leasing_users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(100) NOT NULL,
        phone VARCHAR(20),
        role ENUM('user', 'admin') DEFAULT 'user',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    
    CREATE TABLE IF NOT EXISTS leasing_products (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        price DECIMAL(10,2) NOT NULL,
        monthly_payment DECIMAL(10,2) NOT NULL COMMENT 'Для отображения в каталоге (без учёта аванса/остатка)',
        lease_term_min INT NOT NULL,
        lease_term_max INT NOT NULL,
        advance_percent DECIMAL(5,2) NOT NULL DEFAULT 10 COMMENT 'Аванс в %',
        residual_percent DECIMAL(5,2) NOT NULL DEFAULT 20 COMMENT 'Остаточная стоимость в %',
        image VARCHAR(255) DEFAULT 'placeholder.jpg',
        status TINYINT DEFAULT 1 COMMENT '1 – активен, 0 – неактивен',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    
    CREATE TABLE IF NOT EXISTS leasing_favorites (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        product_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY unique_favorite (user_id, product_id),
        FOREIGN KEY (user_id) REFERENCES leasing_users(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES leasing_products(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    
    CREATE TABLE IF NOT EXISTS leasing_cart (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        product_id INT NOT NULL,
        quantity INT DEFAULT 1,
        selected_lease_term INT DEFAULT NULL COMMENT 'Срок, выбранный пользователем в калькуляторе',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES leasing_users(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES leasing_products(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    
    CREATE TABLE IF NOT EXISTS leasing_orders (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        product_id INT NOT NULL,
        contract_number VARCHAR(50) NOT NULL UNIQUE,
        lease_term INT NOT NULL COMMENT 'Срок в месяцах',
        monthly_payment DECIMAL(10,2) NOT NULL,
        total_amount DECIMAL(10,2) NOT NULL,
        paid_amount DECIMAL(10,2) NOT NULL DEFAULT 0 COMMENT 'Уже выплаченная сумма',
        status ENUM('new', 'approved', 'active', 'returned', 'bought_out', 'expired') DEFAULT 'new',
        start_date DATE,
        end_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES leasing_users(id),
        FOREIGN KEY (product_id) REFERENCES leasing_products(id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    
    CREATE TABLE IF NOT EXISTS leasing_lease_requests (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        request_type ENUM('extend', 'return', 'buyout') NOT NULL,
        status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
        message TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (order_id) REFERENCES leasing_orders(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    
    CREATE TABLE IF NOT EXISTS leasing_payments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        order_id INT NOT NULL,
        amount DECIMAL(10,2) NOT NULL,
        payment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (order_id) REFERENCES leasing_orders(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    
    INSERT INTO leasing_users (email, password, name, role) VALUES
    ('admin@leasing.ru', '$2y$10$Frzy1JE0MC.OBLTsf.pxw.tRL8k7ly/8V59uIoIZERoOqJGKePP4G', 'Администратор', 'admin')
    ON DUPLICATE KEY UPDATE id=id;
    
    INSERT INTO leasing_products (name, description, price, monthly_payment, lease_term_min, lease_term_max, advance_percent, residual_percent, image, status) VALUES
    ('Экскаватор Hitachi ZX200', 'Мощный гусеничный экскаватор для строительных работ. Глубина копания до 6 м.', 3500000.00, 35000.00, 12, 60, 15.00, 25.00, 'excavator.jpg', 1),
    ('Буровая установка Atlas Copco', 'Высокопроизводительная буровая установка для скальных пород.', 5200000.00, 36111.11, 24, 72, 20.00, 30.00, 'drill.jpg', 1),
    ('Компрессорная станция Kaeser', 'Промышленный винтовой компрессор, производительность 10 м³/мин.', 1200000.00, 18750.00, 12, 48, 10.00, 15.00, 'compressor.jpg', 1),
    ('Фронтальный погрузчик Caterpillar 950K', 'Погрузчик с ковшом 3 м³, грузоподъёмность 5 тонн.', 2800000.00, 30333.33, 12, 60, 15.00, 20.00, 'loader.jpg', 1),
    ('Автовышка Aichi SH150', 'Дизельная автовышка с высотой подъёма 15 м.', 3900000.00, 48750.00, 12, 48, 15.00, 25.00, 'aichi.jpg', 1),
    ('Экскаватор-погрузчик JCB 3CX', 'Универсальная машина для земляных и погрузочных работ. Ковш погрузчика 1 м³, глубина копания до 5,5 м.', 4200000.00, 42000.00, 12, 60, 15.00, 25.00, 'backhoe_loader.jpg', 1),
    ('Мини-экскаватор Kubota U27', 'Компактный гусеничный экскаватор для работ в стеснённых условиях. Глубина копания до 2,8 м, масса 2,7 т.', 2300000.00, 33541.67, 12, 48, 10.00, 20.00, 'mini_excavator.jpg', 1),
    ('Бульдозер Komatsu D65', 'Тяжёлый гусеничный бульдозер для планировки грунта и перемещения больших объёмов породы.', 7800000.00, 54166.67, 24, 72, 20.00, 30.00, 'bulldozer.jpg', 1),
    ('Автогрейдер XCMG GR165', 'Полноприводный автогрейдер для профилирования дорог и планировки площадок. Ширина отвала 3,7 м.', 6400000.00, 53333.33, 24, 60, 20.00, 30.00, 'motor_grader.jpg', 1),
    ('Дорожный каток Hamm HD 110', 'Тандемный вибрационный каток массой 11 т для уплотнения асфальта и дорожных оснований.', 4600000.00, 57500.00, 12, 48, 15.00, 25.00, 'road_roller.jpg', 1),
    ('Башенный кран Potain MCT 85', 'Быстромонтируемый башенный кран с грузоподъёмностью до 6 т и высотой подъёма до 60 м.', 8500000.00, 59027.78, 24, 72, 20.00, 30.00, 'tower_crane.jpg', 1),
    ('Автокран Ивановец КС-45717', 'Автомобильный кран на шасси КамАЗ. Грузоподъёмность 25 т, длина телескопической стрелы 28 м.', 6200000.00, 62000.00, 24, 60, 15.00, 25.00, 'truck_crane.jpg', 1),
    ('Самосвал Howo ZZ3257', 'Полноприводный самосвал с кузовом 16 м³ для перевозки грунта, щебня и строительных материалов.', 4100000.00, 44416.67, 12, 60, 15.00, 20.00, 'dump_truck.jpg', 1),
    ('Автобетоносмеситель КамАЗ 58147G', 'Бетоносмеситель с барабаном 7 м³ для доставки готовой смеси на строительные объекты.', 4300000.00, 46583.33, 12, 60, 15.00, 20.00, 'concrete_mixer.jpg', 1),
    ('Бетононасос Putzmeister BSF 36', 'Автобетононасос с распределительной стрелой 36 м для подачи бетона на высоту до 36 м.', 9500000.00, 65972.22, 24, 72, 20.00, 30.00, 'concrete_pump.jpg', 1),
    ('Телескопический погрузчик JCB 531-70', 'Погрузчик с выдвижной стрелой и грузоподъёмностью 3,1 т. Высота подъёма до 7 м.', 4900000.00, 49000.00, 12, 60, 15.00, 25.00, 'telehandler.jpg', 1),
    ('Вилочный погрузчик Toyota 8FG25', 'Дизельный вилочный погрузчик грузоподъёмностью 2,5 т для склада и производственной площадки.', 2100000.00, 32812.50, 12, 48, 10.00, 15.00, 'forklift.jpg', 1),
    ('Дизель-генератор Cummins C150D5', 'Электростанция мощностью 150 кВт в шумозащитном кожухе для автономного электроснабжения объекта.', 1800000.00, 28125.00, 12, 48, 10.00, 15.00, 'generator.jpg', 1),
    ('Сварочный агрегат Denyo D500', 'Передвижная сварочная станция на шасси для выполнения сварочных работ в полевых условиях.', 1350000.00, 28125.00, 12, 36, 10.00, 15.00, 'welding_unit.jpg', 1),
    ('Мини-погрузчик Bobcat S650', 'Компактный погрузчик с бортовым поворотом и быстросменными навесными орудиями. Грузоподъёмность 1,3 т.', 3100000.00, 45208.33, 12, 48, 10.00, 20.00, 'skid_steer.jpg', 1),
    ('Асфальтоукладчик Vogele Super 1600-3', 'Гусеничный асфальтоукладчик с шириной укладки от 2,55 до 7 м для дорожного строительства.', 9800000.00, 68055.56, 24, 72, 20.00, 30.00, 'asphalt_paver.jpg', 1),
    ('Дорожная фреза Wirtgen W 100 Fi', 'Холодная фреза шириной барабана 1 м для снятия асфальтового покрытия и ремонта дорог.', 11500000.00, 79861.11, 24, 72, 20.00, 30.00, 'road_milling.jpg', 1),
    ('Экскаватор гусеничный Komatsu PC300', 'Тяжёлый карьерный экскаватор с ковшом 1,6 м³ для разработки грунта и погрузки горной массы.', 8900000.00, 61805.56, 24, 72, 20.00, 30.00, 'excavator_pc300.jpg', 1),
    ('Манипулятор Hyundai HD78 с КМУ', 'Бортовой грузовик с краном-манипулятором и грузоподъёмностью платформы 5 т.', 2700000.00, 39375.00, 12, 48, 10.00, 20.00, 'manipulator.jpg', 1),
    ('Ричстакер Kalmar DRF450', 'Тяжёлый вилочный погрузчик для обработки контейнеров массой до 45 т в порту и на терминале.', 16500000.00, 108035.71, 24, 84, 20.00, 25.00, 'reach_stacker.jpg', 1)
    ON DUPLICATE KEY UPDATE id=id;
    ```

Настройте подключение к БД:
Отредактируйте файл api/config.php.
Укажите параметры доступа: $host, $dbname, $username, $password.

    $host = 'localhost';
    $dbname = 'leasing_db';
    $username = 'root';
    $password = '';
    
Настройте права на папку uploads (для загрузки изображений):
Установите права 755 (или 777 при проблемах).
Убедитесь, что PHP может записывать файлы в эту папку.

Запустите сайт:
Откройте в браузере URL вашего проекта, например http://localhost/sites/leasing/.
Главная страница откроется автоматически. Навигация через хэши: #/catalog, #/profile, #/admin и т.д.

Тестовый доступ:
Администратор: email admin@leasing.ru, пароль admin123.
Обычный пользователь: зарегистрируйтесь через форму входа (ссылка «Вход» в шапке).

Структура проекта

    /sites/leasing/
    ├── index.html               # Главный HTML-скелет SPA
    ├── css/
    │   └── style.css           # Все стили (адаптивные)
    ├── js/
    │   ├── api.js              # Взаимодействие с сервером (fetch)
    │   └── app.js              # Роутер, рендеринг страниц, логика
    ├── api/                    # Серверные PHP-скрипты (JSON API)
    │   ├── config.php          # Подключение к БД, сессии, константы
    │   ├── auth.php            # Регистрация, логин, выход
    │   ├── products.php        # Список и карточка товара (с фильтрами)
    │   ├── cart.php            # Корзина: получить, добавить, удалить
    │   ├── favorites.php       # Избранное
    │   ├── orders.php          # Создание договора, запросы клиента
    │   ├── payment.php         # Оплата и история платежей
    │   ├── lease_requests.php  # Запросы пользователя
    │   └── admin.php           # Админские функции (договоры, товары, запросы)
    ├── uploads/                # Загруженные изображения товаров
    │   ├── placeholder.jpg
    │   └── (другие картинки)

Основные API-эндпоинты (примеры):

    GET /api/products.php?action=list – список товаров.
    POST /api/auth.php?action=login – вход.
    POST /api/cart.php?action=add – добавить в корзину.
    POST /api/orders.php?action=create – оформить договор.
    POST /api/payment.php?action=make – оплатить.
    POST /api/admin.php?action=update_order – изменить статус договора.

Примечания
- Все API-запросы возвращают JSON, сессии хранятся в cookie.
- Калькулятор лизинга учитывает аванс и остаточную стоимость. Для каждой единицы техники проценты задаются индивидуально в админке (по умолчанию 10% и 20%).
- Платежи – демонстрационные, реального шлюза нет, но данные сохраняются в БД.
- При добавлении товара можно загрузить изображение файлом или указать URL (картинка скачается на сервер).

Возможные проблемы и их решение
- Ошибка 404 при запросах API – проверьте путь API_BASE в js/api.js. Он должен соответствовать фактическому расположению папки api относительно корня сайта.
- Ошибка 500 при оплате – убедитесь, что в БД есть таблицы leasing_payments и leasing_lease_requests. Если нет – выполните соответствующий CREATE.
- Не загружаются изображения – проверьте права на папку uploads и наличие расширения PHP fileinfo.
- Не работают фильтры в каталоге – очистите кэш браузера (Ctrl+F5).

Лицензия
Проект разработан в учебных/демонстрационных целях. Свободно используется и дорабатывается.

Контакты
По вопросам доработки: [gurinava07@mail.ru].

## Тестирование

В папке `tests/` находится интеграционный скрипт `test_api.py`. Он проверяет регистрацию и вход, разграничение прав, каталог, корзину, избранное, оформление договора, активацию, оплату по графику, возврат и выкуп, а также занятость товара. Скрипт создаёт временных пользователей и после проверки удаляет их из базы.

Запуск при поднятом сайте (OpenServer или встроенный сервер PHP):

```
python tests/test_api.py http://localhost:8080
```

Требуется Python 3 и библиотека `requests` (`pip install requests`). Для очистки тестовых данных используется PHP CLI; если он недоступен, временных пользователей можно удалить через phpMyAdmin.

## Каталог и изображения

В каталоге 25 единиц строительной, дорожной, подъёмной и промышленной техники. Фотографии товаров хранятся в папке `uploads/`, список источников и лицензий приведён в `uploads/CREDITS.md`.

## SEO, доступность и производительность

- В корне сайта лежат `robots.txt` и `sitemap.xml`.
- Личный кабинет, корзина, избранное и админка - hash-маршруты SPA, они не являются отдельными URL и закрыты проверкой авторизации. Ответы API отдают `X-Robots-Tag: noindex, nofollow`, для приватных маршрутов в браузере выставляется `meta robots noindex, nofollow`, ссылки на кабинет и корзину помечены `rel="nofollow"`.
- Используется семантическая разметка: `header`, `nav`, `main`, `footer`, `article` для карточек товаров, `section` для каталога и информационных блоков, `form`, `label`, `ul`, `ol`, атрибуты `alt`, `width`, `height`, `aria-label`.
- Для карточек каталога используются миниатюры 450×300 из `uploads/thumbs/` и ленивая загрузка `loading="lazy"` (первые четыре карточки загружаются сразу). Если миниатюры для товара нет, срабатывает fallback на полноразмерное фото.
- Замеры в Edge 1440×900 с отключённым кэшем: главная страница - около 358 КБ вместо 1026 КБ, каталог - около 833 КБ вместо 3310 КБ.
