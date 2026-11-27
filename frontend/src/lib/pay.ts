export const WORKING_DAYS = 26;

export function dailyRate(monthlySalary: number | undefined | null) {
  const salary = Number(monthlySalary) || 0;
  if (salary <= 0) return 0;
  return Math.round((salary / WORKING_DAYS) * 100) / 100;
}
