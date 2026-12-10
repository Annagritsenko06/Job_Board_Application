import { faker } from '@faker-js/faker/locale/ru';
import bcrypt from 'bcrypt';
import { User } from '../models/User';
import { Company } from '../models/Company';

const SALT_ROUNDS = 10;
const PASSWORD_HASH_CACHE: Record<string, string> = {};

async function hash(password: string): Promise<string> {
  if (!PASSWORD_HASH_CACHE[password]) {
    PASSWORD_HASH_CACHE[password] = await bcrypt.hash(password, SALT_ROUNDS);
  }
  return PASSWORD_HASH_CACHE[password];
}

export async function seed(companies: Company[]): Promise<User[]> {
  const defaultPassword = await hash('password123');
  const firstCompany = companies[0];
  const secondCompany = companies[1] ?? firstCompany;

  // Фиксированные тестовые аккаунты
  const fixed = [
    { email: 'admin@jobboard.com',     name: 'Администратор',     role: 'admin'     as const, company_id: undefined },
    { email: 'employer@jobboard.com',  name: 'Иван Работодатель', role: 'employer'  as const, company_id: firstCompany.id },
    { email: 'recruiter@jobboard.com', name: 'Анна Рекрутер',     role: 'recruiter' as const, company_id: firstCompany.id },
    { email: 'candidate@jobboard.com', name: 'Пётр Кандидат',     role: 'candidate' as const, company_id: undefined },
  ];

  const users: User[] = [];

  for (const f of fixed) {
    const [user] = await User.findOrCreate({
      where: { email: f.email },
      defaults: {
        password_hash: defaultPassword,
        name: f.name,
        role: f.role,
        phone: faker.phone.number(),
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(f.name)}&background=FF6B35&color=fff`,
        is_active: true,
        company_id: f.company_id,
      },
    });
    // Update company_id if user already existed
    if (f.company_id && !user.company_id) {
      await user.update({ company_id: f.company_id });
    }
    users.push(user);
  }

  // Дополнительные случайные пользователи
  const roles = ['candidate', 'recruiter', 'employer'] as const;
  for (let i = 0; i < 20; i++) {
    const role = roles[i % roles.length];
    const name = faker.person.fullName();
    const company = role === 'recruiter' || role === 'employer'
      ? faker.helpers.arrayElement(companies)
      : undefined;

    const [user] = await User.findOrCreate({
      where: { email: faker.internet.email({ firstName: name.split(' ')[0], lastName: name.split(' ')[1] }).toLowerCase() },
      defaults: {
        password_hash: defaultPassword,
        name,
        role,
        phone: faker.phone.number(),
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=${faker.color.rgb({ format: 'hex' }).slice(1)}&color=fff`,
        is_active: faker.datatype.boolean({ probability: 0.9 }),
        company_id: company?.id,
      },
    });
    users.push(user);
  }

  console.log(`✅ Users: ${users.length} records`);
  return users;
}
