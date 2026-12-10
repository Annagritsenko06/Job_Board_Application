
const { Sequelize } = require('sequelize');

async function testConnection() {
  console.log(' Тестирование подключения к PostgreSQL...');
  
  const configs = [
    { name: 'Порт 5432, пароль postgres', config: { port: 5432, password: 'postgres' } },
    { name: 'Порт 5433, пароль Superstar7310013', config: { port: 5433, password: 'Superstar7310013' } },
    { name: 'Порт 5432, пароль Superstar7310013', config: { port: 5432, password: 'Superstar7310013' } },
    { name: 'Порт 5433, пароль postgres', config: { port: 5433, password: 'postgres' } }
  ];
  
  for (const test of configs) {
    console.log(`\n Пробуем: ${test.name}`);
    
    try {
      const sequelize = new Sequelize('jobboard', 'postgres', test.config.password, {
        host: 'localhost',
        port: test.config.port,
        dialect: 'postgres',
        logging: false
      });
      
      await sequelize.authenticate();
      console.log(`Успешно! Порт: ${test.config.port}, пароль работает`);
      await sequelize.close();
      return test.config;
    } catch (error) {
      console.log(`Ошибка: ${error.message}`);
    }
  }
  
  console.log('\n Не удалось подключиться ни с одной конфигурацией');
  return null;
}

testConnection().then(result => {
  if (result) {
    console.log(`\n Рекомендуемые настройки для .env:`);
    console.log(`DB_PORT=${result.port}`);
    console.log(`DB_PASSWORD=${result.password}`);
  }
  process.exit(0);
}).catch(err => {
  console.error('Ошибка тестирования:', err);
  process.exit(1);
});