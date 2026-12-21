const ENGLISH_ERROR_MESSAGES: Record<string, string> = {
  'access denied': 'У вас недостаточно прав для этого действия.',
  'account is deactivated': 'Ваш аккаунт заблокирован. Обратитесь к администратору.',
  'account deleted successfully': 'Аккаунт успешно удалён.',
  'application does not belong to this candidate': 'Отклик не принадлежит этому кандидату.',
  'application does not belong to this job': 'Отклик не относится к этой вакансии.',
  'application not found': 'Отклик не найден.',
  'application not found or unauthorized': 'Отклик не найден или у вас нет доступа.',
  'at least one company must be selected': 'Выберите хотя бы одну компанию.',
  'authorization token required': 'Для продолжения необходимо войти в аккаунт.',
  'candidate has already applied to this job': 'Вы уже откликнулись на эту вакансию.',
  'candidate must complete employer interview before receiving offer': 'Перед отправкой предложения кандидат должен пройти собеседование с работодателем.',
  'candidate not found': 'Кандидат не найден.',
  'candidate is already in favorites': 'Этот кандидат уже добавлен в избранное.',
  'cannot delete company with active members': 'Нельзя удалить компанию, к которой прикреплены пользователи.',
  'cannot send offer - interview has no job associated': 'Нельзя отправить предложение: собеседование не связано с вакансией.',
  'company already exists': 'Такая компания уже существует.',
  'company deleted successfully': 'Компания успешно удалена.',
  'company name already taken': 'Компания с таким названием уже существует.',
  'company name is required': 'Укажите название компании.',
  'company not found': 'Компания не найдена.',
  'content is required': 'Введите текст сообщения.',
  'conversation deleted': 'Переписка удалена.',
  'conversation marked as read': 'Сообщения отмечены как прочитанные.',
  'email and password are required': 'Введите адрес электронной почты и пароль.',
  'email, password, name and role are required': 'Заполните адрес электронной почты, пароль, имя и роль.',
  'employer decision already made for this interview': 'Решение по этому собеседованию уже принято.',
  'employer is not assigned to a company': 'Работодатель не прикреплён к компании.',
  'failed to accept offer': 'Не удалось принять предложение. Возможно, его статус уже изменился.',
  'failed to decline offer': 'Не удалось отклонить предложение. Возможно, его статус уже изменился.',
  'failed to send offer': 'Не удалось отправить предложение. Попробуйте ещё раз.',
  'feedback is required': 'Добавьте отзыв.',
  'favorite candidate not found': 'Избранный кандидат не найден.',
  'favorite job not found': 'Избранная вакансия не найдена.',
  'file not found on disk': 'Файл резюме не найден на сервере. Загрузите его повторно.',
  'forbidden': 'У вас недостаточно прав для этого действия.',
  'google authentication failed': 'Не удалось войти через Google. Попробуйте ещё раз.',
  'google oauth is not configured': 'Вход через Google временно недоступен.',
  'http 400': 'Проверьте введённые данные.',
  'http 401': 'Сессия истекла. Войдите в аккаунт ещё раз.',
  'http 403': 'У вас недостаточно прав для этого действия.',
  'http 404': 'Запрашиваемые данные не найдены.',
  'http 409': 'Не удалось выполнить действие: данные уже существуют или изменились.',
  'http 422': 'Не удалось обработать запрос. Проверьте введённые данные.',
  'http 500': 'На сервере произошла ошибка. Попробуйте позже.',
  'http 503': 'Сервис временно недоступен. Попробуйте позже.',
  'invalid or expired token': 'Сессия истекла. Войдите в аккаунт ещё раз.',
  'invalid email or password': 'Неверный адрес электронной почты или пароль.',
  'invalid token': 'Сессия недействительна. Войдите в аккаунт ещё раз.',
  'invalid user id - authentication required': 'Не удалось определить пользователя. Войдите в аккаунт ещё раз.',
  'invalid user id - cannot be empty': 'Не удалось определить пользователя.',
  'interview not found': 'Собеседование не найдено.',
  'job is already in favorites': 'Эта вакансия уже добавлена в избранное.',
  'job is not available for applications': 'Отклик на эту вакансию сейчас недоступен.',
  'job not found': 'Вакансия не найдена.',
  'logged out successfully': 'Вы вышли из аккаунта.',
  'message deleted successfully': 'Сообщение удалено.',
  'message not found': 'Сообщение не найдено.',
  'new job not found': 'Новая вакансия не найдена.',
  'no file attached': 'К этому резюме не прикреплён файл.',
  'no email from google': 'Не удалось получить адрес электронной почты из аккаунта Google.',
  'no file uploaded': 'Выберите файл для загрузки.',
  'no offer to accept': 'Нет предложения, которое можно принять.',
  'no offer to decline': 'Нет предложения, от которого можно отказаться.',
  'not authenticated': 'Сессия истекла. Войдите в аккаунт ещё раз.',
  'only admin can cleanup messages': 'Это действие доступно только администратору.',
  'only candidates can self-register. other roles are created by administrators.': 'Самостоятельно зарегистрироваться могут только кандидаты. Остальные аккаунты создаёт администратор.',
  'only completed employer interviews can be rejected by employer': 'Работодатель может отклонить только завершённое собеседование.',
  'only jobs in review status can be renewed': 'Продлить можно только вакансию, находящуюся на проверке.',
  'only recruiters can have multiple companies': 'К нескольким компаниям можно прикрепить только рекрутера.',
  'primary_company_id is required': 'Выберите основную компанию.',
  'query is required': 'Введите поисковый запрос.',
  'query must contain at least 2 characters': 'Введите не менее двух символов для поиска.',
  'receiver id and content are required': 'Укажите получателя и введите текст сообщения.',
  'resume not found': 'Резюме не найдено.',
  'unauthorized': 'У вас недостаточно прав для этого действия.',
  "unauthorized - employer does not have access to this interview's company": 'У работодателя нет доступа к компании, связанной с этим собеседованием.',
  'user does not have access to this company': 'У вас нет доступа к этой компании.',
  'user not found': 'Пользователь не найден.',
  'user with this email already exists': 'Пользователь с таким адресом электронной почты уже зарегистрирован.',
  'you have already applied to this job': 'Вы уже откликнулись на эту вакансию.',
};

const GENERIC_ERROR = 'Произошла ошибка. Попробуйте ещё раз.';

export function translateErrorMessage(error: unknown, fallback = GENERIC_ERROR): string {
  const message = error instanceof Error
    ? error.message
    : typeof error === 'string'
      ? error
      : '';
  const normalized = message.trim().replace(/\s+/g, ' ').toLowerCase();

  if (!normalized) return fallback;

  const knownTranslation = ENGLISH_ERROR_MESSAGES[normalized];
  if (knownTranslation) return knownTranslation;

  if (normalized.startsWith('invalid role')) {
    return 'Указана недопустимая роль пользователя.';
  }
  if (normalized.includes('company_id') && normalized.includes('does not exist')) {
    return 'Выбранная компания не найдена.';
  }
  if (normalized.includes('primary_company_id') || normalized.includes('company_ids')) {
    return 'Проверьте выбранные компании и основную компанию.';
  }
  if (normalized.startsWith('type must be one of:')) {
    return 'Выбран недопустимый тип собеседования.';
  }
  if (/^http \d+$/.test(normalized)) {
    return 'Не удалось выполнить запрос. Попробуйте ещё раз.';
  }
  if (/failed to fetch|networkerror|load failed|fetch failed|network request failed/.test(normalized)) {
    return 'Не удалось связаться с сервером. Проверьте подключение к интернету и попробуйте ещё раз.';
  }

  if (/[\u0400-\u04ff]/i.test(message)) return message;
  if (/[a-z]/i.test(message)) return fallback;

  return message;
}

export function translateHttpError(message: unknown, status: number): string {
  return translateErrorMessage(message || `HTTP ${status}`);
}
