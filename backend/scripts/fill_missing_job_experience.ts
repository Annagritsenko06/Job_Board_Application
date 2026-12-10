import 'dotenv/config';
import { Op, Transaction } from 'sequelize';
import { Job } from '../models/Job';
import { sequelize } from '../config/database';

const qualificationExperience: Record<string, { min: number; max: number | null }> = {
  'начальный уровень': { min: 0, max: 1 },
  'начальный уровень (до 1 года)': { min: 0, max: 1 },
  'средний уровень': { min: 1, max: 3 },
  'средний уровень (1-3 года)': { min: 1, max: 3 },
  'высокий уровень': { min: 3, max: 6 },
  'высокий уровень (3-6 лет)': { min: 3, max: 6 },
  'руководящий уровень': { min: 6, max: null },
  'руководящий уровень (6+ лет)': { min: 6, max: null }
};

function parseArguments(args: string[]): { apply: boolean; help: boolean } {
  let apply = false;
  let help = false;

  for (const arg of args) {
    if (arg === '--apply') {
      apply = true;
    } else if (arg === '--help' || arg === '-h') {
      help = true;
    } else {
      throw new Error(`Неизвестный параметр: ${arg}`);
    }
  }

  return { apply, help };
}

function getExperienceRange(qualification: string | null | undefined) {
  if (!qualification) return undefined;
  return qualificationExperience[qualification.trim().toLocaleLowerCase('ru-RU')];
}

async function findJobsWithoutExperience(transaction?: Transaction): Promise<Job[]> {
  return Job.findAll({
    where: {
      experience_years_min: { [Op.is]: null },
      experience_years_max: { [Op.is]: null }
    },
    attributes: ['id', 'title', 'qualification', 'status', 'experience_years_min', 'experience_years_max'],
    order: [['status', 'ASC'], ['title', 'ASC']],
    ...(transaction ? { transaction } : {})
  });
}

function printPreview(jobs: Job[]): Job[] {
  const updates = jobs.filter((job) => getExperienceRange(job.qualification));
  const skippedCount = jobs.length - updates.length;

  if (updates.length === 0) {
    console.log('Нет вакансий с пустым опытом и распознанной квалификацией.');
  } else {
    console.log('Распределение вакансий для обновления:');
    const groups = new Map<string, number>();
    for (const job of updates) {
      const key = `${job.status}: ${job.qualification}`;
      groups.set(key, (groups.get(key) ?? 0) + 1);
    }
    for (const [group, count] of groups) {
      console.log(`- ${group}: ${count}`);
    }

    console.log('Примеры (до 10 вакансий):');
    for (const job of updates.slice(0, 10)) {
      const range = getExperienceRange(job.qualification);
      if (!range) continue;
      const experienceLabel = range.max == null
        ? `от ${range.min} лет`
        : `${range.min}-${range.max} лет`;
      console.log(`- ${job.title} [${job.id}] (${job.status}; ${job.qualification}): ${experienceLabel}`);
    }
    if (updates.length > 10) console.log(`... и еще ${updates.length - 10}.`);
  }

  console.log(`Подходят для обновления: ${updates.length}; пропущено из-за неизвестной квалификации: ${skippedCount}.`);
  return updates;
}

async function main(): Promise<void> {
  const { apply, help } = parseArguments(process.argv.slice(2));
  if (help) {
    console.log('Использование: npm run jobs:fill-missing-experience [-- --apply]');
    console.log('Без --apply скрипт только показывает предполагаемые изменения.');
    return;
  }

  try {
    await sequelize.authenticate();
    console.log('Подключение к базе данных установлено.');

    if (!apply) {
      const jobs = await findJobsWithoutExperience();
      printPreview(jobs);
      console.log('Режим просмотра: база не изменена. Для записи запустите скрипт с --apply.');
      return;
    }

    const updatedCount = await sequelize.transaction(async (transaction) => {
      const jobs = await findJobsWithoutExperience(transaction);
      const updates = printPreview(jobs);

      for (const job of updates) {
        const range = getExperienceRange(job.qualification);
        if (!range) continue;
        await job.update({
          experience_years_min: range.min,
          experience_years_max: range.max
        }, { transaction });
      }

      return updates.length;
    });

    console.log(`Обновлено вакансий: ${updatedCount}.`);
  } finally {
    await sequelize.close();
  }
}

main().catch((error: unknown) => {
  console.error('Не удалось заполнить опыт вакансий:', error);
  process.exitCode = 1;
});
