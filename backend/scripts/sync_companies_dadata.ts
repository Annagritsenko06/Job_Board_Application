import dotenv from 'dotenv';
import path from 'path';
import type { BelarusCompany } from '../services/BelarusCompanyService';

interface CompanyRow {
  id: string;
  name: string;
  short_name?: string | null;
  unp?: string | null;
  status?: string | null;
  registration_date?: Date | string | null;
  legal_address?: string | null;
  oked?: string | null;
  oked_name?: string | null;
}

interface CompanyUpdate {
  id: string;
  currentName: string;
  match: BelarusCompany;
  fields: Record<string, string | Date | null>;
}

const delay = (milliseconds: number) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const normalizeUnp = (value: string | null | undefined) =>
  value?.replace(/\D/g, '') || '';

function getTrailingUnp(value: string | null | undefined): string {
  const match = value?.match(/(?:^|\D)(\d{9})\s*$/);
  return match?.[1] || '';
}

function getCompanyUnp(company: Pick<CompanyRow, 'unp' | 'name'>): string {
  return normalizeUnp(company.unp) || getTrailingUnp(company.name);
}

function normalizeSuggestion(suggestion: BelarusCompany): BelarusCompany {
  const unp = normalizeUnp(suggestion.unp) || getTrailingUnp(suggestion.name);
  const name = suggestion.name.replace(/\s+\d{9}\s*$/, '').trim();
  return { ...suggestion, name, unp: unp || undefined };
}

function isActiveCompany(suggestion: BelarusCompany): boolean {
  const status = suggestion.status?.toLowerCase() || '';
  return !/(ликвид|прекращ|закрыт|недейств|liquidat|terminated|inactive|dissolv)/i.test(status);
}

function parseArguments(args: string[]) {
  let apply = false;

  for (let index = 0; index < args.length; index += 1) {
    if (args[index] === '--apply') {
      apply = true;
    } else if (args[index] === '--help' || args[index] === '-h') {
      return { help: true, apply };
    } else {
      throw new Error(`Неизвестный параметр: ${args[index]}`);
    }
  }

  return { help: false, apply };
}

function getCompanyFields(match: BelarusCompany): Record<string, string | Date | null> {
  const registrationDate = match.registrationDate
    ? new Date(match.registrationDate)
    : null;

  return {
    name: match.name,
    short_name: match.shortName?.trim() || null,
    unp: match.unp || null,
    status: match.status?.trim() || null,
    registration_date: registrationDate && !Number.isNaN(registrationDate.getTime())
      ? registrationDate
      : null,
    legal_address: match.legalAddress?.trim() || null,
    oked: match.oked?.trim() || null,
    oked_name: match.okedName?.trim() || null
  };
}

function printUsage() {
  console.log(`Обновление реквизитов компаний через DaData.

По умолчанию работает только предварительный просмотр:
  npm run companies:sync-dadata

Применить изменения:
  npm run companies:sync-dadata -- --apply

Компании с УНП, подтверждённым DaData, сохраняются без изменений.
Остальным подбирается уникальная компания из результатов DaData.
Скрипт сохраняет ID и не изменяет вакансии, отклики и другие связи.`);
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  if (options.help) {
    printUsage();
    return;
  }

  dotenv.config({ path: path.resolve(__dirname, '../.env') });
  if (!process.env.DADATA_API_KEY) {
    throw new Error('В backend/.env не задан DADATA_API_KEY.');
  }

  const [{ sequelize }, { Company }, { BelarusCompanyService }] = await Promise.all([
    import('../config/database'),
    import('../models/Company'),
    import('../services/BelarusCompanyService')
  ]);
  const dadata = new BelarusCompanyService();

  try {
    await sequelize.authenticate();
    const companies = await Company.findAll({ order: [['name', 'ASC']] });
    const companyRows = companies.map((company) => company.get({ plain: true }) as CompanyRow);
    const confirmedUnps = new Set<string>();
    const rowsToReplace: Array<{ company: CompanyRow; suggestions: BelarusCompany[] }> = [];
    const candidatePool = new Map<string, BelarusCompany>();

    console.log(`Найдено компаний: ${companyRows.length}.`);
    console.log(options.apply ? 'Режим: применение замен.' : 'Режим: предварительный просмотр, база не изменяется.');

    for (const company of companyRows) {
      const currentUnp = getCompanyUnp(company);
      if (currentUnp) {
        const verification = (await dadata.searchCompany(currentUnp))
          .map(normalizeSuggestion)
          .find((suggestion) => suggestion.unp === currentUnp && isActiveCompany(suggestion));
        if (verification) {
          confirmedUnps.add(currentUnp);
          console.log(`[ПОДТВЕРЖДЕНА, БЕЗ ИЗМЕНЕНИЙ] ${company.id} | ${company.name} | ${verification.name} | УНП: ${currentUnp}`);
          await delay(150);
          continue;
        }
      }

      const suggestions = (await dadata.searchCompany(company.name))
        .map(normalizeSuggestion)
        .filter((suggestion) => suggestion.name && suggestion.unp && isActiveCompany(suggestion));
      for (const suggestion of suggestions) {
        candidatePool.set(suggestion.unp as string, suggestion);
      }
      rowsToReplace.push({ company, suggestions });
      await delay(150);
    }

    const usedUnps = new Set(confirmedUnps);
    const updates: CompanyUpdate[] = [];
    const unresolved: CompanyRow[] = [];

    for (const { company, suggestions } of rowsToReplace) {
      const match = suggestions.find((suggestion) => !usedUnps.has(suggestion.unp as string));
      if (!match) {
        unresolved.push(company);
        continue;
      }
      usedUnps.add(match.unp as string);
      updates.push({
        id: company.id,
        currentName: company.name,
        match,
        fields: getCompanyFields(match)
      });
    }

    if (unresolved.length > 0) {
      const fallbackQueries = ['ООО', 'ОДО', 'Частное предприятие', 'Минск', 'Гомель', 'Брест', 'Витебск', 'Гродно', 'Могилев'];
      for (const query of fallbackQueries) {
        const availableCandidates = Array.from(candidatePool.keys())
          .filter((unp) => !usedUnps.has(unp)).length;
        if (availableCandidates >= unresolved.length) break;

        const suggestions = (await dadata.searchCompany(query))
          .map(normalizeSuggestion)
          .filter((suggestion) => suggestion.name && suggestion.unp && isActiveCompany(suggestion));
        for (const suggestion of suggestions) {
          candidatePool.set(suggestion.unp as string, suggestion);
        }
        await delay(150);
      }

      for (const company of unresolved) {
        const match = Array.from(candidatePool.values())
          .find((suggestion) => !usedUnps.has(suggestion.unp as string));
        if (!match) {
          console.log(`[НЕ НАЙДЕНА КОМПАНИЯ ДЛЯ ЗАМЕНЫ] ${company.id} | ${company.name}`);
          continue;
        }
        usedUnps.add(match.unp as string);
        updates.push({
          id: company.id,
          currentName: company.name,
          match,
          fields: getCompanyFields(match)
        });
      }
    }

    for (const update of updates) {
      console.log(`[БУДЕТ ЗАМЕНЕНА] ${update.id} | ${update.currentName} -> ${update.match.name} | УНП: ${update.match.unp}`);
    }

    if (updates.length === 0) {
      console.log('Нет компаний, которые можно обновить.');
      return;
    }

    if (!options.apply) {
      console.log(`\nПредварительный итог: будут заменены ${updates.length} компаний; подтверждённые компании не затрагиваются.`);
      console.log('Проверьте выбранные компании, затем повторите запуск с --apply.');
      return;
    }

    await sequelize.transaction(async (transaction) => {
      for (const update of updates) {
        const company = await Company.findByPk(update.id, { transaction, lock: transaction.LOCK.UPDATE });
        if (!company) throw new Error(`Компания ${update.id} исчезла из базы во время обновления.`);
        await company.update(update.fields, { transaction });
      }
    });

    for (const update of updates) {
      console.log(`[ОБНОВЛЕНО] ${update.id} | ${update.currentName} -> ${update.match.name}`);
    }
    console.log(`Готово. Заменено компаний: ${updates.length}; подтверждённых без изменений: ${confirmedUnps.size}.`);
  } finally {
    await sequelize.close();
  }
}

main().catch((error: unknown) => {
  console.error('Обновление компаний не выполнено:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
