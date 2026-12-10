import { Model, ModelStatic, FindOptions, CreateOptions, UpdateOptions, DestroyOptions } from 'sequelize';


export class BaseRepository<
  M extends Model,
  TAttributes = any,
  TCreationAttributes = TAttributes
> {
  protected model: ModelStatic<M>;

  constructor(model: ModelStatic<M>) {
    this.model = model;
  }

 
  async findAll(options?: FindOptions): Promise<M[]> {
    return this.model.findAll(options);
  }

 
  async findById(id: string, options?: FindOptions): Promise<M | null> {
    return this.model.findByPk(id, options);
  }

  async findOne(options: FindOptions): Promise<M | null> {
    return this.model.findOne(options);
  }

 
  async create(data: TCreationAttributes, options?: CreateOptions): Promise<M> {
    return this.model.create(data as any, options);
  }

  
  async update(
    id: string,
    data: Partial<TAttributes>,
    options?: UpdateOptions
  ): Promise<[number, M[]]> {
    const result = await this.model.update(data, {
      where: { id } as any,
      returning: true,
      ...options
    });
    
    if (Array.isArray(result) && result.length === 1) {
      const [affectedCount] = result;
      const updatedRecords = await this.model.findAll({ where: { id } as any });
      return [affectedCount, updatedRecords];
    }
    
    return result as unknown as [number, M[]];
  }

  
  async delete(id: string, options?: DestroyOptions): Promise<number> {
    return this.model.destroy({
      where: { id } as any,
      ...options
    });
  }

 
  async count(options?: FindOptions): Promise<number> {
    return this.model.count(options);
  }

  async exists(id: string): Promise<boolean> {
    const count = await this.model.count({
      where: { id } as any
    });
    return count > 0;
  }

  
  async findOrCreate(
    options: FindOptions & { defaults: TCreationAttributes }
  ): Promise<[M, boolean]> {
    return this.model.findOrCreate(options as any);
  }

  async bulkCreate(
    records: TCreationAttributes[],
    options?: CreateOptions
  ): Promise<M[]> {
    return this.model.bulkCreate(records as any[], options);
  }
}
