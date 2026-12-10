import { Sequelize } from 'sequelize';

// Test database configuration
const testConfig = {
  database: process.env.DB_NAME ? `${process.env.DB_NAME}_test` : 'jobboard_test',
  username: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  dialect: 'postgres' as const,
  logging: false, 
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000
  },
  define: {
    timestamps: true,
    underscored: true
  }
};

export const testSequelize = new Sequelize(testConfig);

export const setupTestDatabase = async () => {
  try {
    await testSequelize.authenticate();
    console.log('Test database connection established successfully.');
    
    await testSequelize.sync({ force: true });
    console.log('Test database synchronized.');
  } catch (error) {
    console.error('Unable to connect to test database:', error);
    throw error;
  }
};

export const closeTestDatabase = async () => {
  try {
    await testSequelize.close();
    console.log('Test database connection closed.');
  } catch (error) {
    console.error('Error closing test database:', error);
    throw error;
  }
};

export const clearTestDatabase = async () => {
  try {
    await testSequelize.sync({ force: true });
    console.log('Test database cleared.');
  } catch (error) {
    console.error('Error clearing test database:', error);
    throw error;
  }
};
