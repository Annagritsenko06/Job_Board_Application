"use strict";

Object.defineProperty(exports, "__esModule", { value: true });
exports.up = up;
exports.down = down;

async function up(queryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE "interviews" 
    ADD COLUMN IF NOT EXISTS "employer_decision" VARCHAR(10) CHECK ("employer_decision" IN ('hired', 'rejected'));
  `);
}

async function down(queryInterface) {
  await queryInterface.sequelize.query(`
    ALTER TABLE "interviews" 
    DROP COLUMN IF EXISTS "employer_decision";
  `);
}
