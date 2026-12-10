import { faker } from '@faker-js/faker/locale/ru';
import { Favorite } from '../models/Favorite';
import { Job } from '../models/Job';
import { User } from '../models/User';

export async function seed(users: User[], jobs: Job[]): Promise<Favorite[]> {
  const candidates = users.filter(u => u.role === 'candidate');
  const recruiters = users.filter(u => u.role === 'recruiter');
  const publishedJobs = jobs.filter(j => j.status === 'published');
  const favorites: Favorite[] = [];
  const seenJobs = new Set<string>();
  const seenCandidates = new Set<string>();

  // Кандидаты добавляют вакансии в избранное
  for (const candidate of candidates) {
    const targetJobs = faker.helpers.arrayElements(publishedJobs, faker.number.int({ min: 1, max: 4 }));
    for (const job of targetJobs) {
      const key = `${candidate.id}-${job.id}`;
      if (seenJobs.has(key)) continue;
      seenJobs.add(key);
      const fav = await Favorite.create({ user_id: candidate.id, job_id: job.id });
      favorites.push(fav);
    }
  }

  // Рекрутеры добавляют кандидатов в избранное
  for (const recruiter of recruiters) {
    const targetCandidates = faker.helpers.arrayElements(candidates, faker.number.int({ min: 1, max: 3 }));
    for (const candidate of targetCandidates) {
      const key = `${recruiter.id}-${candidate.id}`;
      if (seenCandidates.has(key)) continue;
      seenCandidates.add(key);
      const fav = await Favorite.create({
        user_id: recruiter.id,
        candidate_id: candidate.id,
        notes: faker.datatype.boolean({ probability: 0.5 }) ? faker.lorem.sentence() : undefined,
      });
      favorites.push(fav);
    }
  }

  console.log(`✅ Favorites: ${favorites.length} records`);
  return favorites;
}
