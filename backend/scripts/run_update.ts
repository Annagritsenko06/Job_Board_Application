import { Sequelize } from 'sequelize';

async function runUpdate() {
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
    console.log('Running data update script...');
    
    await sequelize.authenticate();
    console.log('Database connection established successfully.');

    console.log('Update completed successfully!');
  } catch (error) {
    console.error('Update failed:', error);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
}

runUpdate();
