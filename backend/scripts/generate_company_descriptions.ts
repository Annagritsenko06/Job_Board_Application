import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

interface CompanyRow {
  id: string;
  name: string;
  short_name?: string | null;
  status?: string | null;
  registration_date?: Date | string | null;
  legal_address?: string | null;
  oked?: string | null;
  oked_name?: string | null;
  description?: string | null;
}

function parseArguments(args: string[]) {
  let apply = false;

  for (const arg of args) {
    if (arg === '--apply') {
      apply = true;
    } else if (arg === '--help' || arg === '-h') {
      return { help: true, apply };
    } else {
      throw new Error(`Неизвестный параметр: ${arg}`);
    }
  }

  return { help: false, apply };
}

function getRegisteredYear(value: CompanyRow['registration_date']): string | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : String(date.getFullYear());
}

function getStatusLabel(value: string): string {
  const normalized = value.trim().toLowerCase();
  if (['active', 'действующая', 'действует'].includes(normalized)) return 'действующая';
  if (['liquidated', 'ликвидирована', 'ликвидировано'].includes(normalized)) return 'ликвидирована';
  if (['in liquidation', 'в процессе ликвидации'].includes(normalized)) return 'находится в процессе ликвидации';
  return value.trim();
}

function generateDescription(company: CompanyRow): string {
  const introductions = [
    `«${company.name}» — компания, представленная в каталоге работодателей JobBoard. Профиль помогает соискателям заранее познакомиться с организацией и изучить основные сведения, доступные в её карточке. Здесь собраны данные о наименовании, регистрации и заявленном направлении деятельности.`,
    `Профиль «${company.name}» создан для того, чтобы соискателям было проще сориентироваться в информации о работодателе. В нём собраны доступные реквизиты и описание направления деятельности, а предложения о работе можно рассматривать отдельно — в карточках вакансий.`,
    `В каталоге JobBoard представлена компания «${company.name}». На этой странице соискатель может ознакомиться с доступной информацией об организации, её реквизитами и опубликованными вакансиями, если они размещены.`
  ];
  const variant = Array.from(company.id).reduce((sum, character) => sum + character.charCodeAt(0), 0)
    % introductions.length;
  const paragraphs = [introductions[variant]];
  const facts: string[] = [];

  if (company.short_name?.trim() && company.short_name.trim() !== company.name.trim()) {
    facts.push(`Краткое наименование организации — «${company.short_name.trim()}»`);
  }

  if (company.oked_name?.trim()) {
    facts.push(`в профиле указано направление деятельности «${company.oked_name.trim()}»`);
  } else if (company.oked?.trim()) {
    facts.push(`основной вид деятельности обозначен кодом ОКЭД ${company.oked.trim()}`);
  }

  const registeredYear = getRegisteredYear(company.registration_date);
  if (registeredYear) {
    facts.push(`год регистрации — ${registeredYear}`);
  }

  if (company.status?.trim()) {
    facts.push(`указанный в профиле статус — «${getStatusLabel(company.status)}»`);
  }

  if (facts.length > 0) {
    paragraphs.push(`По сведениям, сохранённым в профиле, ${facts.join('; ')}.`);
  }

  if (company.legal_address?.trim()) {
    paragraphs.push(`Адрес регистрации компании: ${company.legal_address.trim()}.`);
  }

  if (company.oked_name?.trim()) {
    paragraphs.push(
      `Указанное направление деятельности — ${company.oked_name.trim()} — помогает соискателям ` +
      'сопоставить профиль организации со своим опытом и профессиональными интересами. Эти сведения ' +
      'дают общий ориентир, но не обязательно описывают все задачи компании и не заменяют список ' +
      'обязанностей по конкретной должности.'
    );
  } else if (company.oked?.trim()) {
    paragraphs.push(
      `В реквизитах указан код ОКЭД ${company.oked.trim()}, обозначающий классификацию основного ` +
      'вида деятельности. Код помогает определить профиль по классификатору, однако сам по себе ' +
      'не раскрывает повседневные задачи организации или содержание конкретных должностей. ' +
      'Дополнительные сведения о работе стоит искать в карточках вакансий.'
    );
  } else {
    paragraphs.push(
      'Подробное текстовое описание специализации в профиле не указано. Чтобы лучше понять, ' +
      'какие направления и задачи актуальны для соискателя, следует изучить опубликованные вакансии, ' +
      'перечень обязанностей и требования к опыту и навыкам.'
    );
  }

  paragraphs.push(
    'Если компания разместила вакансии на JobBoard, в каждой из них можно отдельно изучить ' +
    'основные обязанности, требования к кандидату, формат занятости, место работы, график и ' +
    'другие условия, указанные работодателем. Перед откликом полезно соотнести эти параметры ' +
    'со своим опытом, навыками и ожиданиями от следующего места работы.'
  );
  paragraphs.push(
    'Профиль компании дополняет описание вакансии: он помогает понять, от имени какой организации ' +
    'опубликовано предложение, и ознакомиться с доступными сведениями о ней. Если размещено несколько ' +
    'вакансий, требования и условия в них могут отличаться, поэтому каждое предложение стоит оценивать ' +
    'отдельно.'
  );
  paragraphs.push(
    'Отклик на вакансию отправляется через её карточку. Там же можно вернуться к описанию позиции, ' +
    'проверить требования и условия, а затем принять решение об отклике. Детали будущей работы, ' +
    'не перечисленные в объявлении, можно уточнить у работодателя в ходе общения.'
  );

  return paragraphs.join('\n\n');
}

function printUsage() {
  console.log(`Создание описаний компаний по сведениям, уже сохранённым в базе.

Предварительный просмотр (база не изменяется):
  npm run companies:generate-descriptions

Заменить описания у всех компаний:
  npm run companies:generate-descriptions -- --apply

Перед применением скрипт сохранит старые описания в JSON-файл в backend/backups.
Логотипы, реквизиты, ID компаний и связи с вакансиями не меняются.`);
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  if (options.help) {
    printUsage();
    return;
  }

  dotenv.config({ path: path.resolve(__dirname, '../.env') });
  const [{ sequelize }, { Company }] = await Promise.all([
    import('../config/database'),
    import('../models/Company')
  ]);

  try {
    await sequelize.authenticate();
    const companies = await Company.findAll({ order: [['name', 'ASC']] });
    const rows = companies.map((company) => company.get({ plain: true }) as CompanyRow);
    const updates = rows.map((company) => ({
      company,
      description: generateDescription(company)
    }));

    console.log(`Найдено компаний: ${updates.length}.`);
    console.log(options.apply
      ? 'Режим: замена описаний у всех компаний.'
      : 'Режим: предварительный просмотр, база не изменяется.');

    for (const { company, description } of updates) {
      console.log(`\n[${options.apply ? 'БУДЕТ ЗАПИСАНО' : 'ПРЕДПРОСМОТР'}] ${company.id} | ${company.name}`);
      console.log(description);
    }

    if (!options.apply) {
      console.log(`\nПредварительный итог: будут заменены описания у ${updates.length} компаний.`);
      console.log('Проверьте текст, затем повторите запуск с --apply.');
      return;
    }

    if (updates.length === 0) {
      console.log('В базе нет компаний для обновления.');
      return;
    }

    const backupDirectory = path.resolve(__dirname, '../backups');
    fs.mkdirSync(backupDirectory, { recursive: true });
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = path.join(backupDirectory, `company-descriptions-${timestamp}.json`);
    fs.writeFileSync(
      backupPath,
      JSON.stringify({
        created_at: new Date().toISOString(),
        companies: rows.map(({ id, name, description }) => ({ id, name, description: description ?? null }))
      }, null, 2),
      'utf8'
    );
    console.log(`Резервная копия старых описаний: ${backupPath}`);

    await sequelize.transaction(async (transaction) => {
      for (const { company, description } of updates) {
        const record = await Company.findByPk(company.id, {
          transaction,
          lock: transaction.LOCK.UPDATE
        });
        if (!record) throw new Error(`Компания ${company.id} исчезла из базы во время обновления.`);
        await record.update({ description }, { transaction });
      }
    });

    console.log(`Готово. Обновлено описаний: ${updates.length}.`);
  } finally {
    await sequelize.close();
  }
}

main().catch((error: unknown) => {
  console.error('Не удалось создать описания компаний:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
