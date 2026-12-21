import { describe, expect, it } from 'vitest';
import { translateHttpError } from './errorMessages';

describe('translateHttpError', () => {
  it('translates invalid login credentials without revealing which value is incorrect', () => {
    expect(translateHttpError('Invalid email or password', 400))
      .toBe('Неверный адрес электронной почты или пароль.');
  });

  it.each([
    ['Access denied', 'У вас недостаточно прав для этого действия.'],
    ['Not authenticated', 'Сессия истекла. Войдите в аккаунт ещё раз.'],
    ['Unauthorized', 'У вас недостаточно прав для этого действия.'],
    ['Forbidden', 'У вас недостаточно прав для этого действия.'],
    ['Unauthorized - employer does not have access to this interview\'s company', 'У работодателя нет доступа к компании, связанной с этим собеседованием.'],
    ['Failed to send offer', 'Не удалось отправить предложение. Попробуйте ещё раз.'],
    ['Failed to accept offer', 'Не удалось принять предложение. Возможно, его статус уже изменился.'],
    ['Failed to decline offer', 'Не удалось отклонить предложение. Возможно, его статус уже изменился.'],
    ['Only jobs in review status can be renewed', 'Продлить можно только вакансию, находящуюся на проверке.'],
    ['No file attached', 'К этому резюме не прикреплён файл.'],
    ['File not found on disk', 'Файл резюме не найден на сервере. Загрузите его повторно.'],
  ])('translates backend error "%s"', (message, expected) => {
    expect(translateHttpError(message, 400)).toBe(expected);
  });
});
