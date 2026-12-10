// tests/setup.ts
// @ts-nocheck
import { beforeAll, afterAll, jest } from '@jest/globals';

process.env.DADATA_API_KEY = 'jest-test-key';

jest.mock('sequelize', () => {
 const DataTypes = {
  STRING: jest.fn().mockImplementation((length) => `VARCHAR(${length})`),
  INTEGER: jest.fn().mockReturnValue('INTEGER'),
  BIGINT: jest.fn().mockReturnValue('BIGINT'),
  BOOLEAN: jest.fn().mockReturnValue('BOOLEAN'),
  DATE: jest.fn().mockReturnValue('TIMESTAMP'),
  DATEONLY: jest.fn().mockReturnValue('DATE'),
  TEXT: jest.fn().mockReturnValue('TEXT'),
  UUID: jest.fn().mockReturnValue('UUID'),
  UUIDV4: jest.fn().mockReturnValue('UUIDV4'),
  ENUM: jest.fn().mockImplementation((...args) => 'ENUM'),
  ARRAY: jest.fn().mockImplementation((type) => `${type}[]`),
  JSON: jest.fn().mockReturnValue('JSONB'),
  JSONB: jest.fn().mockReturnValue('JSONB'),
  DECIMAL: jest.fn().mockImplementation((precision, scale) => 'DECIMAL'),
  FLOAT: jest.fn().mockReturnValue('FLOAT'),
  DOUBLE: jest.fn().mockReturnValue('DOUBLE PRECISION'),
  VIRTUAL: jest.fn().mockReturnValue('VIRTUAL'),
};

  class MockModel {
    static init() { return this; }
    static associate() {}
    static findAll() { return Promise.resolve([]); }
    static findOne() { return Promise.resolve(null); }
    static findByPk() { return Promise.resolve(null); }
    static create() { return Promise.resolve({}); }
    static update() { return Promise.resolve([0]); }
    static destroy() { return Promise.resolve(0); }
    static belongsTo() { return this; }
    static hasMany() { return this; }
    static belongsToMany() { return this; }
  }

  const mockSequelizeInstance = {
    authenticate: jest.fn().mockResolvedValue(undefined),
    sync: jest.fn().mockResolvedValue(undefined),
    close: jest.fn().mockResolvedValue(undefined),
    define: jest.fn().mockReturnValue(MockModel),
    model: jest.fn().mockReturnValue(MockModel),
    models: {},
    transaction: jest.fn().mockResolvedValue({
      commit: jest.fn(),
      rollback: jest.fn(),
    }),
    QueryTypes: {},
  };

  return {
    Sequelize: jest.fn().mockImplementation(() => mockSequelizeInstance),
    DataTypes,
    Model: MockModel,
    Op: {
      eq: Symbol('eq'),
      ne: Symbol('ne'),
      gt: Symbol('gt'),
      lt: Symbol('lt'),
      gte: Symbol('gte'),
      lte: Symbol('lte'),
      like: Symbol('like'),
      notLike: Symbol('notLike'),
      iLike: Symbol('iLike'),
      notILike: Symbol('notILike'),
      in: Symbol('in'),
      notIn: Symbol('notIn'),
      between: Symbol('between'),
      notBetween: Symbol('notBetween'),
      and: Symbol('and'),
      or: Symbol('or'),
      col: Symbol('col'),
    },
    fn: jest.fn().mockReturnValue({}),
    col: jest.fn().mockReturnValue({}),
    literal: jest.fn().mockReturnValue({}),
    where: jest.fn().mockReturnValue({}),
    ValidationError: class extends Error {},
    UniqueConstraintError: class extends Error {},
    ForeignKeyConstraintError: class extends Error {},
  };
});

jest.mock('../config/database', () => ({
  sequelize: {
    authenticate: jest.fn().mockResolvedValue(undefined),
    sync: jest.fn().mockResolvedValue(undefined),
    close: jest.fn().mockResolvedValue(undefined),
    define: jest.fn().mockReturnValue({}),
    models: {},
  },
  Sequelize: jest.fn(),
}));

jest.mock('../models/User', () => {
  const MockModel = class {
    static init() { return this; }
    static associate() {}
    static findAll() { return Promise.resolve([]); }
    static findOne() { return Promise.resolve(null); }
    static findByPk() { return Promise.resolve(null); }
    static create() { return Promise.resolve({}); }
    static update() { return Promise.resolve([0]); }
    static destroy() { return Promise.resolve(0); }
    static belongsTo() { return this; }
    static belongsToMany() { return this; }
    static hasMany() { return this; }
  };
  return { User: MockModel };
});

jest.mock('../models/Job', () => {
  const MockModel = class {
    static init() { return this; }
    static associate() {}
    static findAll() { return Promise.resolve([]); }
    static findOne() { return Promise.resolve(null); }
    static findByPk() { return Promise.resolve(null); }
    static create() { return Promise.resolve({}); }
    static update() { return Promise.resolve([0]); }
    static destroy() { return Promise.resolve(0); }
    static belongsTo() { return this; }
    static belongsToMany() { return this; }
    static hasMany() { return this; }
  };
  return { Job: MockModel };
});

jest.mock('../models/Application', () => {
  const MockModel = class {
    static init() { return this; }
    static associate() {}
    static findAll() { return Promise.resolve([]); }
    static findOne() { return Promise.resolve(null); }
    static findByPk() { return Promise.resolve(null); }
    static create() { return Promise.resolve({}); }
    static update() { return Promise.resolve([0]); }
    static destroy() { return Promise.resolve(0); }
  };
  return { Application: MockModel };
});

jest.mock('../models/Company', () => {
  const MockModel = class {
    static init() { return this; }
    static associate() {}
    static findAll() { return Promise.resolve([]); }
    static findOne() { return Promise.resolve(null); }
    static findByPk() { return Promise.resolve(null); }
    static create() { return Promise.resolve({}); }
    static update() { return Promise.resolve([0]); }
    static destroy() { return Promise.resolve(0); }
    static belongsTo() { return this; }
    static belongsToMany() { return this; }
    static hasMany() { return this; }
  };
  return { Company: MockModel };
});

jest.mock('../models/Message', () => {
  const MockModel = class {
    static init() { return this; }
    static associate() {}
    static findAll() { return Promise.resolve([]); }
    static findOne() { return Promise.resolve(null); }
    static findByPk() { return Promise.resolve(null); }
    static create() { return Promise.resolve({}); }
    static update() { return Promise.resolve([0]); }
    static destroy() { return Promise.resolve(0); }
    static belongsTo() { return this; }
    static belongsToMany() { return this; }
    static hasMany() { return this; }
  };
  return { Message: MockModel };
});

beforeAll(() => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

afterAll(() => {
  jest.restoreAllMocks();
});