import { Sequelize } from 'sequelize';

async function checkExpiredJobs() {
  const sequelize = new Sequelize({
    database: process.env.DB_NAME || 'jobboard',
    username: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'Superstar7310013',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5433'),
    dialect: 'postgres',
    logging: console.log,
  });

  try {
    console.log('Checking for expired jobs...');
    
    await sequelize.authenticate();
    console.log('Database connection established successfully.');

    const [updatedCount] = await sequelize.query(`
      UPDATE jobs 
      SET status = 'inactive' 
      WHERE status = 'active' 
      AND deadline < CURRENT_DATE
    `);

    console.log(`Updated ${updatedCount} expired jobs to inactive status.`);
    
  } catch (error) {
    console.error('Failed to check expired jobs:', error);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
}

checkExpiredJobs();
