import { QueryInterface, DataTypes } from 'sequelize';
import { Sequelize } from 'sequelize';
//запускала командой: PS D:\6SEM\PROJECT\Job_Board_Website_Design — рабочая\backend> docker exec -it jobboard-backend sh -c "npx sequelize-cli db:migrate --migrations-path dist/migrations --name 011_add_company_details --url 'postgres://postgres:Superstar7310013@postgres:5432/jobboard'"
export async function up(queryInterface: QueryInterface): Promise<void> {
  const table = await queryInterface.describeTable('companies');

  if (!table.unp) {
    await queryInterface.addColumn('companies', 'unp', {
      type: DataTypes.STRING(20),
      allowNull: true
    });
  }
    if (!table.short_name) {
    await queryInterface.addColumn('companies', 'short_name', {
      type: DataTypes.STRING(20),
      allowNull: true
    });
  }

  if (!table.status) {
    await queryInterface.addColumn('companies', 'status', {
      type: DataTypes.STRING(50),
      allowNull: true
    });
  }

  if (!table.registration_date) {
    await queryInterface.addColumn('companies', 'registration_date', {
      type: DataTypes.DATE,
      allowNull: true
    });
  }

  if (!table.legal_address) {
    await queryInterface.addColumn('companies', 'legal_address', {
      type: DataTypes.TEXT,
      allowNull: true
    });
  }

  if (!table.oked) {
    await queryInterface.addColumn('companies', 'oked', {
      type: DataTypes.STRING(20),
      allowNull: true
    });
  }
  if (!table.oked_name) {
    await queryInterface.addColumn('companies', 'oked_name', {
      type: DataTypes.STRING(20),
      allowNull: true
    });
  }

  // UNP должен быть уникальным только для заполненных значений.
  // NULL может встречаться у старых компаний.
  await queryInterface.sequelize.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS "companies_unp_unique"
    ON "companies" ("unp")
    WHERE "unp" IS NOT NULL
  `);
}

export async function down(queryInterface: QueryInterface): Promise<void> {
  await queryInterface.sequelize.query(`
    DROP INDEX IF EXISTS "companies_unp_unique"
  `);

  const table = await queryInterface.describeTable('companies');

  if (table.oked) {
    await queryInterface.removeColumn('companies', 'oked');
  }

  if (table.legal_address) {
    await queryInterface.removeColumn('companies', 'legal_address');
  }

  if (table.registration_date) {
    await queryInterface.removeColumn('companies', 'registration_date');
  }

  if (table.status) {
    await queryInterface.removeColumn('companies', 'status');
  }

  if (table.unp) {
    await queryInterface.removeColumn('companies', 'unp');
  }
   if (table.short_name) {
    await queryInterface.removeColumn('companies', 'short_name');
  }
  if (table.oked_name) {
    await queryInterface.removeColumn('companies', 'oked_name');
  }
}

async function runMigration() {
  const sequelize = new Sequelize({
    database: process.env.DB_NAME || 'jobboard',
    username: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5433,
    dialect: 'postgres',
    logging: console.log,
  });

  try {
    await sequelize.authenticate();
    console.log('Database connected.');

    const queryInterface = sequelize.getQueryInterface();

    console.log('Running 011_add_company_details...');
    await up(queryInterface);

    console.log('Migration completed successfully.');
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
}

runMigration();
