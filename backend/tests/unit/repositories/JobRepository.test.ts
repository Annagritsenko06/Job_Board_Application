import { col, fn, Op, where as sequelizeWhere } from 'sequelize';
import { JobRepository } from '../../../repositories/JobRepository';
import { Job } from '../../../models/Job';

describe('JobRepository.search', () => {
  it('combines multiple filter values with the expected OR matching', async () => {
    const repository = new JobRepository();
    const findAll = jest.spyOn(repository, 'findAll').mockResolvedValue([] as Job[]);

    await repository.search({
      query: 'developer',
      location: 'Минск',
      employment_types: ['full-time', 'part-time'],
      qualifications: ['Начальный уровень', 'Средний уровень'],
      salary_min: 1500,
      salary_max: 3500,
      is_remote: true,
      skills: ['React', 'TypeScript']
    });

    const where = findAll.mock.calls[0][0]?.where as Record<PropertyKey, any>;
    expect(where.employment_type).toEqual({
      [Op.in]: ['full-time', 'part-time']
    });
    expect(where.location).toEqual({ [Op.iLike]: '%Минск%' });
    expect(where.salary_max).toEqual({ [Op.gte]: 1500 });
    expect(where.salary_min).toEqual({ [Op.lte]: 3500 });
    expect(where.is_remote).toBe(true);
    expect(where[Op.and]).toEqual([
      {
        [Op.or]: [
          { title: { [Op.iLike]: '%developer%' } },
          { description: { [Op.iLike]: '%developer%' } },
          { '$company.name$': { [Op.iLike]: '%developer%' } }
        ]
      },
      {
        [Op.or]: [
          { qualification: { [Op.iLike]: '%Начальный уровень%' } },
          { qualification: { [Op.iLike]: '%Средний уровень%' } }
        ]
      },
      {
        [Op.or]: [
          sequelizeWhere(fn('array_to_string', col('skills'), ','), { [Op.iLike]: '%React%' }),
          sequelizeWhere(fn('array_to_string', col('skills'), ','), { [Op.iLike]: '%TypeScript%' })
        ]
      }
    ]);
  });

  it('ignores blank skill values and trims search terms', async () => {
    const repository = new JobRepository();
    const findAll = jest.spyOn(repository, 'findAll').mockResolvedValue([] as Job[]);

    await repository.search({ skills: ['  react ', '  '] });

    const whereClause = findAll.mock.calls[0][0]?.where as Record<PropertyKey, any>;
    expect(whereClause[Op.and]).toEqual([
      {
        [Op.or]: [
          sequelizeWhere(fn('array_to_string', col('skills'), ','), { [Op.iLike]: '%react%' })
        ]
      }
    ]);
  });

  it('matches overlapping experience ranges and includes unspecified bounds', async () => {
    const repository = new JobRepository();
    const findAll = jest.spyOn(repository, 'findAll').mockResolvedValue([] as Job[]);

    await repository.search({
      experience_years_min: 4,
      experience_years_max: 6
    });

    const whereClause = findAll.mock.calls[0][0]?.where as Record<PropertyKey, any>;
    expect(whereClause[Op.and]).toEqual([
      {
        [Op.or]: [
          { experience_years_max: { [Op.gte]: 4 } },
          { experience_years_max: null }
        ]
      },
      {
        [Op.or]: [
          { experience_years_min: { [Op.lte]: 6 } },
          { experience_years_min: null }
        ]
      }
    ]);
  });
});
