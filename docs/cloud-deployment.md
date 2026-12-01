# Облачное размещение Sapar

Выполнила: Бружа Дарья, ИИ-402. Проверено 1 декабря 2026 года.

Клиент: https://sapar-hotel-booking.vercel.app
Express: https://sapar-hotel-booking.onrender.com
GitHub: https://github.com/dashabruzha/sapar-hotel-booking (закрытый).

Кластер Atlas Sapar, база sapar, роль пользователя readWrite только для sapar. Разрешены исходящие диапазоны Render Oregon 74.220.48.0/24 и 74.220.56.0/24. MONGODB_URI и JWT_SECRET хранятся в Render, BACKEND_URL в Vercel. Production не подменяет API локальными данными.

Render srv-dc79urk0916s73f22hp0, бесплатный сервис, npm ci && npm run build, npm run start, /health. Vercel Other, dist. Регистрация создает guest. Отдельный облачный администратор не создавался; обе роли и CRUD проверены локально.

Результаты: 24 локальных теста API, 6 тестов шлюза, 12 облачных проверок. В браузере создана и отменена бронь SP-D4697F5A, ее документ проверен в Atlas. Индексы hotels имеют состояние READY. В Render видны запросы API. Протокол docs/cloud-test-results.json не содержит паролей и токенов.

Бесплатный сервер может запускаться с задержкой после простоя. Настоящих платежей и заказов гостиницам нет. Три СРО в этот этап не входят.
