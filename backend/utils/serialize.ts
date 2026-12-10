

export function serialize(instance: any): any {
  if (!instance) return instance;
  if (Array.isArray(instance)) return instance.map(serialize);

  const plain = typeof instance.get === 'function'
    ? instance.get({ plain: true })
    : { ...instance };
    

  if (plain.createdAt !== undefined && plain.created_at === undefined) {
    plain.created_at = plain.createdAt;
  }
  if (plain.updatedAt !== undefined && plain.updated_at === undefined) {
    plain.updated_at = plain.updatedAt;
  }
  delete plain.createdAt;
  delete plain.updatedAt;

  for (const key of Object.keys(plain)) {
    if (plain[key] && typeof plain[key] === 'object' && !Array.isArray(plain[key]) && !(plain[key] instanceof Date)) {
      plain[key] = serialize(plain[key]);
    } else if (Array.isArray(plain[key])) {
      plain[key] = plain[key].map(serialize);
    }
  }

  return plain;
}
