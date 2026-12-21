import { Sequelize } from 'sequelize';
import { QueryInterface } from 'sequelize';

import { up as createCompaniesTable } from '../migrations/01_create_companies_table';
import { up as createUsersTable } from '../migrations/02_create_users_table';
import { up as createJobsTable } from '../migrations/03_create_jobs_table';
import { up as createResumesTable } from '../migrations/04_create_resumes_table';
import { up as createApplicationsTable } from '../migrations/05_create_applications_table';
import { up as createInterviewsTable } from '../migrations/06_create_interviews_table';
import { up as createMessagesTable } from '../migrations/07_create_messages_table';
import { up as createFavoritesTable } from '../migrations/08_create_favorites_table';
import { up as createUserCompaniesTable } from '../migrations/09_create_user_companies_table';
import { up as fixInterviewTypeEnum } from '../migrations/009_fix_interview_type_enum';
import { up as addCompanyDetails } from '../migrations/011_add_company_details';
import { up as addJobExperienceYears } from '../migrations/012_add_job_experience_years';
import { up as addJobExperienceRange } from '../migrations/013_add_job_experience_range';
import { up as removeResumeCertifications } from '../migrations/015_remove_resume_certifications';
async function runMigrations() {
  const sequelize = new Sequelize({
    database: process.env.DB_NAME || 'jobboard',
    username: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'Superstar7310013',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5433'),
    dialect: 'postgres',
    logging: console.log,
  });

  const queryInterface: QueryInterface = sequelize.getQueryInterface();

  try {
    console.log('Starting database migrations...');
    
    await sequelize.authenticate();
    console.log('Database connection established successfully.');

    console.log('Creating companies table...');
    await createCompaniesTable(queryInterface);
    
    console.log('Creating users table...');
    await createUsersTable(queryInterface);
    
    console.log('Creating jobs table...');
    await createJobsTable(queryInterface);
    
    console.log('Creating resumes table...');
    await createResumesTable(queryInterface);
    
    console.log('Creating applications table...');
    await createApplicationsTable(queryInterface);
    
    console.log('Creating interviews table...');
    await createInterviewsTable(queryInterface);
    
    console.log('Creating messages table...');
    await createMessagesTable(queryInterface);
    
    console.log('Creating favorites table...');
    await createFavoritesTable(queryInterface);
    
    console.log('Creating user_companies table...');
    await createUserCompaniesTable(queryInterface);
    
    console.log('Fixing interview type enum...');
    await fixInterviewTypeEnum(queryInterface);
    
    console.log('Skipping employer decision migration (JS file)...');
    console.log('Adding company details...');
    await addCompanyDetails(queryInterface);
    console.log('Adding job experience years...');
    await addJobExperienceYears(queryInterface);
    console.log('Adding job experience range...');
    await addJobExperienceRange(queryInterface);
    console.log('Removing resume certifications...');
    await removeResumeCertifications(queryInterface);

    console.log('All migrations completed successfully!');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
}

runMigrations();
