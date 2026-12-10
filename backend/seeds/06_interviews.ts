import { faker } from '@faker-js/faker/locale/ru';
import { Interview } from '../models/Interview';
import { Application } from '../models/Application';
import { User } from '../models/User';

const TYPES = ['technical', 'employer', 'phone', 'video'] as const;
const STATUSES = ['scheduled', 'completed', 'cancelled'] as const;
const RESULTS = ['passed', 'failed', 'pending'] as const;
const LOCATIONS = ['Google Meet', 'Zoom', 'Microsoft Teams', 'Офис, переговорная 1', 'Офис, переговорная 2', 'Телефон'];

export async function seed(users: User[], applications: Application[]): Promise<Interview[]> {
  const recruiters = users.filter(u => u.role === 'recruiter');
  const employers = users.filter(u => u.role === 'employer');

  // Берём отклики со статусом interview/offer/accepted
  const eligibleApps = applications.filter(a =>
    ['interview', 'offer', 'accepted'].includes(a.status)
  );

  const interviews: Interview[] = [];

  for (const app of eligibleApps) {
    const type = faker.helpers.arrayElement(TYPES);
    const interviewer = type === 'employer'
      ? faker.helpers.arrayElement(employers)
      : faker.helpers.arrayElement(recruiters);

    const status = faker.helpers.arrayElement(STATUSES);
    const scheduledAt = faker.date.between({
      from: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
      to: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    });

    const interview = await Interview.create({
      application_id: app.id,
      interviewer_id: interviewer.id,
      candidate_id: app.candidate_id,
      type,
      status,
      scheduled_at: scheduledAt,
      duration_minutes: faker.helpers.arrayElement([30, 45, 60, 90]),
      location: faker.helpers.arrayElement(LOCATIONS),
      notes: faker.datatype.boolean({ probability: 0.6 }) ? faker.lorem.sentence() : undefined,
    });

    interviews.push(interview);
  }

  console.log(`✅ Interviews: ${interviews.length} records`);
  return interviews;
}
