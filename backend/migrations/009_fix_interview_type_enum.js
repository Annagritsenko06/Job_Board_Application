"use strict";

Object.defineProperty(exports, "__esModule", { value: true });
exports.up = up;
exports.down = down;

async function up(queryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TYPE "enum_interviews_type" ADD VALUE IF NOT EXISTS 'completed';
  `);
}

async function down(queryInterface) {
  await queryInterface.sequelize.query(`
    DELETE FROM pg_enum 
    WHERE enumtypid = (
      SELECT oid FROM pg_type 
      WHERE typname = 'enum_interviews_type'
    ) 
    AND enumlabel = 'completed';
  `);
}
