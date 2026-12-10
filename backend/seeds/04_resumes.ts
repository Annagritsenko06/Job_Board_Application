import { faker } from '@faker-js/faker/locale/ru';
import { Resume } from '../models/Resume';
import { User } from '../models/User';

const ALL_SKILLS = [
  'JavaScript', 'TypeScript', 'React', 'Vue.js', 'Angular', 'Node.js',
  'Python', 'Django', 'FastAPI', 'Java', 'Spring Boot', 'PostgreSQL',
  'MySQL', 'MongoDB', 'Redis', 'Docker', 'Kubernetes', 'AWS', 'Git',
  'REST API', 'GraphQL', 'Figma', 'Agile', 'Scrum',
];

const POSITIONS = [
  'Frontend Developer', 'Backend Developer', 'Fullstack Developer',
  'DevOps Engineer', 'QA Engineer', 'Product Manager', 'UI/UX Designer',
  'Data Scientist', 'Mobile Developer', 'System Analyst',
];

const UNIVERSITIES = [
  'МГУ им. Ломоносова', 'МФТИ', 'НИУ ВШЭ', 'МГТУ им. Баумана',
  'СПбГУ', 'ИТМО', 'Новосибирский ГУ', 'УрФУ',
];

export async function seed(users: User[]): Promise<Resume[]> {
  const candidates = users.filter(u => u.role === 'candidate');
  const resumes: Resume[] = [];

  for (const candidate of candidates) {
    const count = faker.number.int({ min: 1, max: 2 });
    for (let i = 0; i < count; i++) {
      const position = faker.helpers.arrayElement(POSITIONS);
      const skills = faker.helpers.arrayElements(ALL_SKILLS, faker.number.int({ min: 4, max: 8 }));
      const expYears = faker.number.int({ min: 1, max: 8 });

      const experience = Array.from({ length: faker.number.int({ min: 1, max: 3 }) }, (_, idx) => {
        const endYear = 2026 - idx * 2;
        const startYear = endYear - faker.number.int({ min: 1, max: 2 });
        return {
          company: faker.company.name(),
          position,
          start_date: `${startYear}-01`,
          end_date: idx === 0 ? 'по настоящее время' : `${endYear}-12`,
          description: faker.lorem.sentence(),
        };
      });

      const education = [{
        institution: faker.helpers.arrayElement(UNIVERSITIES),
        degree: faker.helpers.arrayElement(['Бакалавр', 'Магистр', 'Специалист']),
        field: faker.helpers.arrayElement(['Информатика', 'Прикладная математика', 'Программная инженерия', 'Менеджмент']),
        start_date: `${2026 - expYears - faker.number.int({ min: 0, max: 2 })}-09`,
        end_date: `${2026 - expYears}-06`,
      }];

      const languages = [
        { language: 'Русский', level: 'Родной' },
        { language: 'Английский', level: faker.helpers.arrayElement(['A2', 'B1', 'B2', 'C1']) },
      ];

      const resume = await Resume.create({
        candidate_id: candidate.id,
        title: `${position} — ${candidate.name}`,
        summary: faker.lorem.paragraph(),
        skills,
        experience,
        education,
        languages,
        is_primary: i === 0,
        is_public: faker.datatype.boolean({ probability: 0.8 }),
      });

      resumes.push(resume);
    }
  }

  console.log(`✅ Resumes: ${resumes.length} records`);
  return resumes;
}
