import { faker } from '@faker-js/faker/locale/ru';
import { Application } from '../models/Application';
import { Job } from '../models/Job';
import { Resume } from '../models/Resume';
import { User } from '../models/User';

const STATUSES = ['pending', 'reviewing', 'interview', 'offer', 'accepted', 'rejected'] as const;

export async function seed(users: User[], jobs: Job[], resumes: Resume[]): Promise<Application[]> {
  const candidates = users.filter(u => u.role === 'candidate');
  const publishedJobs = jobs.filter(j => j.status === 'published');

  if (publishedJobs.length === 0) throw new Error('No published jobs found');

  const applications: Application[] = [];
  const seen = new Set<string>();

  for (const candidate of candidates) {
    const candidateResumes = resumes.filter(r => r.candidate_id === candidate.id);
    const resume = candidateResumes[0];

    // Каждый кандидат откликается на 2-5 вакансий
    const targetJobs = faker.helpers.arrayElements(publishedJobs, faker.number.int({ min: 2, max: 5 }));

    for (const job of targetJobs) {
      const key = `${job.id}-${candidate.id}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const status = faker.helpers.arrayElement(STATUSES);
      const appliedAt = faker.date.recent({ days: 60 });

      const app = await Application.create({
        job_id: job.id,
        candidate_id: candidate.id,
        status,
        recruiter_notes: ['reviewing', 'interview', 'offer', 'accepted', 'rejected'].includes(status)
          ? faker.lorem.sentence()
          : undefined,
        applied_at: appliedAt,
        reviewed_at: status !== 'pending' ? faker.date.between({ from: appliedAt, to: new Date() }) : undefined,
      });

      applications.push(app);
    }
  }

  // Обновляем счётчик откликов в вакансиях
  for (const job of publishedJobs) {
    const count = applications.filter(a => a.job_id === job.id).length;
    await job.update({ applications_count: count });
  }

  console.log(`✅ Applications: ${applications.length} records`);
  return applications;
}
