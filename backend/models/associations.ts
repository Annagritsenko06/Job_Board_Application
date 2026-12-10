import { Company } from './Company';
import { User } from './User';
import { Job } from './Job';
import { UserCompany } from './UserCompany';
import { Message } from './Message';

export function setupAssociations(): void {

  Company.hasMany(Job,  { foreignKey: 'company_id', as: 'jobs' });
  
  User.belongsToMany(Company, {
    through: UserCompany,
    foreignKey: 'user_id',
    otherKey: 'company_id',
    as: 'companies'
  });
  
  Company.belongsToMany(User, {
    through: UserCompany,
    foreignKey: 'company_id',
    otherKey: 'user_id',
    as: 'users'
  });
  
  UserCompany.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
  UserCompany.belongsTo(Company, { foreignKey: 'company_id', as: 'company' });
  
  User.hasMany(UserCompany, { foreignKey: 'user_id', as: 'userCompanies' });
  Company.hasMany(UserCompany, { foreignKey: 'company_id', as: 'companyUsers' });

  User.belongsTo(Company, { foreignKey: 'company_id', as: 'primaryCompany' });
  Company.hasMany(User, { foreignKey: 'company_id', as: 'primaryMembers' });

  Job.belongsTo(Company, { foreignKey: 'company_id', as: 'company' });
 
  Message.belongsTo(Job, { foreignKey: 'job_id', as: 'job' });
}
