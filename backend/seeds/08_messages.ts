import { faker } from '@faker-js/faker/locale/ru';
import { Message } from '../models/Message';
import { Application } from '../models/Application';
import { User } from '../models/User';

const RECRUITER_MESSAGES = [
  'Здравствуйте! Мы рассмотрели ваше резюме и хотели бы пригласить вас на собеседование.',
  'Добрый день! Ваш опыт нас заинтересовал. Когда вам удобно пообщаться?',
  'Приглашаем вас на техническое собеседование. Вам удобно на следующей неделе?',
  'Поздравляем! Вы успешно прошли первый этап отбора.',
  'Мы готовы сделать вам оффер. Когда можем обсудить детали?',
];

const CANDIDATE_MESSAGES = [
  'Здравствуйте! Благодарю за приглашение. Когда планируется собеседование?',
  'Добрый день! Я готов к собеседованию. Мне удобно в любой день на следующей неделе.',
  'Спасибо за ответ! Подтверждаю участие.',
  'Здравствуйте, у меня есть несколько вопросов по вакансии.',
  'Благодарю за оффер! Готов обсудить условия.',
];

export async function seed(users: User[], applications: Application[]): Promise<Message[]> {
  const recruiters = users.filter(u => u.role === 'recruiter');
  const candidates = users.filter(u => u.role === 'candidate');
  const messages: Message[] = [];

  // Диалоги по откликам
  const activeApps = applications.filter(a =>
    ['reviewing', 'interview', 'offer', 'accepted'].includes(a.status)
  );

  for (const app of activeApps) {
    const recruiter = faker.helpers.arrayElement(recruiters);
    const msgCount = faker.number.int({ min: 2, max: 6 });
    let lastDate = faker.date.recent({ days: 30 });

    for (let i = 0; i < msgCount; i++) {
      const isRecruiter = i % 2 === 0;
      const sender = isRecruiter ? recruiter : { id: app.candidate_id };
      const receiver = isRecruiter ? { id: app.candidate_id } : recruiter;
      const text = isRecruiter
        ? faker.helpers.arrayElement(RECRUITER_MESSAGES)
        : faker.helpers.arrayElement(CANDIDATE_MESSAGES);

      lastDate = new Date(lastDate.getTime() + faker.number.int({ min: 10, max: 120 }) * 60 * 1000);

      const msg = await Message.create({
        sender_id: sender.id,
        receiver_id: receiver.id,
        content: text,
        application_id: app.id,
        is_read: faker.datatype.boolean({ probability: 0.7 }),
        created_at: lastDate,
        updated_at: lastDate,
      } as any);

      messages.push(msg);
    }
  }

  // Несколько свободных диалогов (без привязки к отклику) - УБРАНО чтобы избежать ошибок
  // Все сообщения должны быть привязаны к отклику

  console.log(`✅ Messages: ${messages.length} records`);
  return messages;
}
