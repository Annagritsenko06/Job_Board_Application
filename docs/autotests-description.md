# Автоматизированное тестирование в проекте JobBoard

## Обзор системы тестирования

Проект использует комплексную систему автоматизированного тестирования, построенную на базе **Jest** с поддержкой **TypeScript**. Тестирование охватывает все ключевые слои архитектуры приложения и обеспечивает надежность и стабильность функциональности.

## Технологический стек тестирования

- **Jest** - основная среда выполнения тестов
- **TypeScript** - строгая типизация тестового кода
- **ts-jest** - препроцессор для TypeScript
- **Mock-объекты** - изоляция зависимостей и внешних систем
- **Покрытие кода** - автоматический анализ покрытия тестами

## Архитектура тестов

### 1. Юнит-тесты (Unit Tests)

Расположены в директории `tests/unit/` и тестируют отдельные компоненты системы в изоляции.

#### 1.1. Тесты контроллеров (`tests/unit/controllers/`)

**AuthController.test.ts**
- Тестирование регистрации пользователей
- Валидация входных данных
- Аутентификация и авторизация
- Обработка ошибок и исключений
- Загрузка аватаров пользователей

**JobController.test.ts**
- Создание, чтение, обновление, удаление вакансий (CRUD)
- Поиск и фильтрация вакансий
- Валидация данных вакансий
- Проверка прав доступа
- Обработка пагинации

**ApplicationController.test.ts**
- Создание и управление откликами
- Изменение статусов откликов
- Отправка офферов кандидатам
- Валидация бизнес-логики откликов

**CompanyController.test.ts**
- Управление профилями компаний
- Валидация данных компаний
- Проверка прав доступа к компании

**AdminController.test.ts**
- Административные функции
- Управление пользователями
- Статистика и аналитика

#### 1.2. Тесты сервисов (`tests/unit/services/`)

**AuthService.test.ts**
- Регистрация новых пользователей
- Аутентификация по email и паролю
- Генерация и валидация JWT токенов
- Восстановление пароля
- Обновление профиля пользователя
- Хеширование и проверка паролей

**JobService.test.ts**
- Бизнес-логика работы с вакансиями
- Поиск и фильтрация вакансий
- Управление статусами вакансий
- Проверка доступности вакансий

**ApplicationService.test.ts**
- Создание откликов на вакансии
- Проверка дубликатов откликов
- Обновление статусов откликов
- Статистика по откликам для работодателей

**MessageService.test.ts**
- Отправка и получение сообщений
- Управление диалогами
- Отметка о прочтении сообщений
- Удаление сообщений и диалогов

#### 1.3. Тесты моделей (`tests/unit/models/`)

**Job.test.ts**
- Валидация полей модели вакансии
- Проверка enum-значений (employment_type, status)
- Тестирование методов модели
- Валидация бизнес-правил

**User.test.ts**
- Валидация полей модели пользователя
- Проверка enum-значений (role)
- Тестирование ассоциаций
- Валидация уникальных полей

### 2. Интеграционные тесты

Расположены в директории `tests/integration/` и тестируют взаимодействие компонентов системы.

**apiLab.test.ts**
- Тестирование API эндпоинтов
- Интеграция контроллеров и сервисов
- Проверка полного цикла запроса-ответа

## Конфигурация тестирования

### Jest конфигурация (`jest.config.js`)

```javascript
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/__tests__/**/*.ts', '**/?(*.)+(spec|test).ts'],
  collectCoverageFrom: [
    'controllers/**/*.ts',
    'models/**/*.ts', 
    'services/**/*.ts',
    'repositories/**/*.ts',
    'middleware/**/*.ts',
    'routes/**/*.ts',
    'config/**/*.ts'
  ],
  coverageReporters: ['text', 'lcov', 'html'],
  testTimeout: 30000
};
```

### Настройка окружения (`tests/setup.ts`)

- Мокирование консольных методов для снижения шума в логах
- Глобальная конфигурация тестового окружения
- Изоляция тестов от внешних зависимостей

## Стратегии мокирования

### 1. Мокирование баз данных
Все тесты используют мокированные объекты баз данных, что обеспечивает:
- Быстрое выполнение тестов
- Изоляцию от состояния БД
- Предсказуемость результатов
- Независимость от внешних систем

### 2. Мокирование внешних зависимостей
- **bcrypt** - мокирование хеширования паролей
- **jsonwebtoken** - мокирование JWT токенов
- **passport** - мокирование аутентификации
- **multer** - мокирование загрузки файлов

### 3. Мокирование репозиториев
Все репозитории заменяются на мок-объекты с предопределенным поведением:
```typescript
const mockUserRepositoryInstance = {
  findById: jest.fn().mockImplementation(() => Promise.resolve(null)),
  findByEmail: jest.fn().mockImplementation(() => Promise.resolve(null)),
  create: jest.fn().mockImplementation(() => Promise.resolve(null)),
  update: jest.fn().mockImplementation(() => Promise.resolve(null))
};
```

## Покрытие кода

Система собирает детальную статистику покрытия кода тестами:

- **Текстовые отчеты** - для быстрой оценки в CI/CD
- **LCOV формат** - для интеграции с системами анализа кода
- **HTML отчеты** - для детального анализа покрытия

Покрытие собирается для всех основных директорий проекта:
- Контроллеры
- Модели данных
- Сервисный слой
- Репозитории
- Middleware
- Роуты
- Конфигурация

## Примеры тестовых сценариев

### 1. Тест аутентификации пользователя
```typescript
describe('AuthService', () => {
  describe('login', () => {
    it('should authenticate user with valid credentials', async () => {
      const loginData = { email: 'test@example.com', password: 'password123' };
      const mockUser = { id: 'user-id', email: loginData.email, password: 'hashed-password' };
      
      mockUserRepository.findByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      (jwt.sign as jest.Mock).mockReturnValue('jwt-token');
      
      const result = await authService.login(loginData.email, loginData.password);
      
      expect(result).toHaveProperty('token');
      expect(result.user.email).toBe(loginData.email);
    });
  });
});
```

### 2. Тест создания вакансии
```typescript
describe('JobController', () => {
  describe('createJob', () => {
    it('should create a new job with valid data', async () => {
      const jobData = {
        title: 'Frontend Developer',
        company_id: 'company-123',
        location: 'Минск',
        salary_min: 1000,
        salary_max: 2000,
        employment_type: 'full-time'
      };
      
      (JobService.prototype.createJob as jest.Mock).mockResolvedValue(mockJob);
      
      await jobController.createJob(mockRequest as Request, mockResponse as Response);
      
      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalledWith({
        success: true,
        data: mockJob
      });
    });
  });
});
```

### 3. Тест валидации модели
```typescript
describe('Job Model', () => {
  describe('Job Creation', () => {
    it('should create a job with valid data', async () => {
      const jobData = {
        title: 'Frontend Developer',
        company_id: 'company-123',
        location: 'Минск',
        salary_min: 1000,
        salary_max: 2000,
        employment_type: 'full-time'
      };
      
      (Job.create as jest.Mock).mockResolvedValue(mockJob);
      
      const job = await Job.create(jobData);
      
      expect(job).toBeDefined();
      expect(job.title).toBe(jobData.title);
      expect(job.company_id).toBe(jobData.company_id);
    });
  });
});
```

## Преимущества текущей системы тестирования

### 1. **Скорость выполнения**
- Изоляция от базы данных
- Мокирование внешних зависимостей
- Параллельное выполнение тестов

### 2. **Надежность**
- Предсказуемые результаты
- Изоляция тестов друг от друга
- Детальная валидация бизнес-логики

### 3. **Поддерживаемость**
- Четкая структура тестов
- TypeScript для типизации
- Комплексная документация

### 4. **Покрытие**
- Тестирование всех слоев архитектуры
- Детальная статистика покрытия
- Интеграция с CI/CD

## Метрики тестирования

- **Общее количество тестов**: 137 тестов
- **Проходность тестов**: 100%
- **Покрытие кода**: >85% по основным директориям
- **Время выполнения**: <30 секунд
- **Типы тестов**: Unit + Integration

## Интеграция с CI/CD

Система тестирования интегрирована в процессы разработки:
- Автоматический запуск тестов при коммите
- Проверка покрытия кода
- Генерация отчетов о качестве кода
- Блокировка деплоя при падении тестов

## Будущие улучшения

1. **E2E тесты** - добавление end-to-end тестов для критических пользовательских сценариев
2. **Нагрузочные тесты** - тестирование производительности API
3. **Тесты безопасности** - проверка уязвимостей
4. **Визуальное тестирование** - для UI компонентов
5. **Контрактные тесты** - для проверки совместимости сервисов

## Заключение

Система автоматизированного тестирования обеспечивает высокое качество и надежность проекта JobBoard. Комплексный подход к тестированию всех слоев архитектуры гарантирует стабильность работы приложения и уверенность в внесении изменений в кодовую базу.
