const getNominativeYearUnit = (years: number): string => {
  const lastTwoDigits = years % 100;
  const lastDigit = years % 10;
  if (lastTwoDigits >= 11 && lastTwoDigits <= 14) return 'лет';
  if (lastDigit === 1) return 'год';
  if (lastDigit >= 2 && lastDigit <= 4) return 'года';
  return 'лет';
};

const getGenitiveYearUnit = (years: number): string => {
  const lastTwoDigits = years % 100;
  if (lastTwoDigits >= 11 && lastTwoDigits <= 14) return 'лет';
  return years % 10 === 1 ? 'года' : 'лет';
};

export function formatExperience(min: number | null | undefined, max: number | null | undefined): string {
  if (min == null && max == null) return '';
  if ((min === 0 && max === 0) || (min == null && max === 0)) return 'Без опыта';
  if (min === 0 && max == null) return 'Можно без опыта';
  if (min === 0 && max != null) return `Без опыта — до ${max} ${getGenitiveYearUnit(max)}`;
  if (min != null && max != null && min === max) return `${min} ${getNominativeYearUnit(min)}`;
  if (min != null && max != null) return `${min}–${max} ${getNominativeYearUnit(max)}`;
  if (min != null) return `От ${min} ${getGenitiveYearUnit(min)}`;
  if (max != null) return `До ${max} ${getGenitiveYearUnit(max)}`;
  return '';
}
