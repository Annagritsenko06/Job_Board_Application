import { sequelize } from '../config/database';
import * as fs from 'fs';
import * as path from 'path';

async function runSeeds() {
  try {
    console.log('Starting database seeding...');

    await sequelize.authenticate();
    console.log('Database connection established successfully.');

    await sequelize.sync({ force: false });
    console.log('Models synchronized successfully.');

    const seedsDir = path.join(__dirname, '../seeds');
    const seedFiles = fs.readdirSync(seedsDir)
      .filter(file => file.endsWith('.ts'))
      .sort();

    let companies: any[] = [];
    let users: any[] = [];
    let jobs: any[] = [];
    let resumes: any[] = [];
    let applications: any[] = [];
    let interviews: any[] = [];
    let favorites: any[] = [];
    let messages: any[] = [];

    for (const file of seedFiles) {
      console.log(`Running seed: ${file}`);
      const seedModule = await import(path.join(seedsDir, file));
      
      if (typeof seedModule.seed === 'function') {
        let result;
        
        switch (file) {
          case '01_companies.ts':
            result = await seedModule.seed();
            companies = result || [];
            break;
          
          case '02_users.ts':
            result = await seedModule.seed(companies);
            users = result || [];
            break;
          
          case '03_jobs.ts':
            result = await seedModule.seed(users);
            jobs = result || [];
            break;
          
          case '04_resumes.ts':
            result = await seedModule.seed(users);
            resumes = result || [];
            break;
          
          case '05_applications.ts':
            result = await seedModule.seed(users, jobs,resumes);
            applications = result || [];
            break;
          
          case '06_interviews.ts':
            result = await seedModule.seed(users,applications);
            interviews = result || [];
            break;
          
          case '07_favorites.ts':
            result = await seedModule.seed(users, jobs);
            favorites = result || [];
            break;
          
          case '08_messages.ts':
            result = await seedModule.seed(users, applications);
            messages = result || [];
            break;
          
          default:
            result = await seedModule.seed();
            break;
        }
        
        console.log(` ${file} completed`);
      } else {
        console.log(`  No seed function found in ${file}`);
      }
    }

    console.log('All seeds completed successfully!');
    console.log(`Summary: ${companies.length} companies, ${users.length} users, ${jobs.length} jobs, etc.`);
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  }
}

runSeeds();