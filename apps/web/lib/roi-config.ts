/**
 * ROI Calculator Configuration Constants
 *
 * These values can be adjusted to reflect current pricing, market rates,
 * and expected performance improvements for Boost implementation.
 */

export const ROI_CONFIG = {
  // Pricing Configuration
  BOOST_YEARLY_COST: 5000, // Base yearly cost of Boost subscription
  BOOST_PER_SUBMISSION_COST: 5, // Cost per submission/entrepreneur

  // Base Labor Cost Configuration (for small organizations)
  BASE_STAFF_HOURLY_RATE: 45, // Base hourly rate for small organizations
  MAX_STAFF_HOURLY_RATE: 120, // Maximum hourly rate for large organizations

  // Base Employee Count Configuration
  BASE_EMPLOYEE_COUNT: 3, // Base number of employees for small organizations
  MAX_EMPLOYEE_COUNT: 25, // Maximum estimated employees for large organizations

  // Efficiency Improvements (as percentages)
  TIME_REDUCTION_PERCENTAGE: 0.6, // 60% reduction in intake process time
  ENGAGEMENT_INCREASE_PERCENTAGE: 0.25, // 25% increase in entrepreneur engagement
  RETENTION_INCREASE_PERCENTAGE: 0.15, // 15% increase in entrepreneur retention
  YEAR_2_GROWTH_FACTOR: 0.2, // 20% growth in entrepreneurs supported in year 2

  // Complexity Scaling Factors
  COMPLEXITY_FACTORS: {
    PROGRAMS_WEIGHT: 0.4, // Weight of number of programs in complexity
    INTAKE_TIME_WEIGHT: 0.3, // Weight of intake time in complexity
    ENTREPRENEURS_WEIGHT: 0.3, // Weight of entrepreneurs served in complexity
  },

  // Additional Configuration Options
  DEFAULT_VALUES: {
    ENTREPRENEURS_PER_YEAR: 600,
    AVG_INTAKE_TIME_HOURS: 4,
    NUMBER_OF_PROGRAMS: 5,
  },

  // Display Configuration
  CURRENCY_SYMBOL: "$",
  DECIMAL_PLACES: 0, // For displaying monetary values
  TIME_DECIMAL_PLACES: 1, // For displaying time values
} as const;

/**
 * Calculate a normalized organizational complexity score from program volume and workflows.
 *
 * Inputs are normalized and combined using the configured complexity weights to produce a value in the 0–1 range.
 *
 * @param entrepreneursPerYear - Total entrepreneurs served per year
 * @param avgIntakeTimeHours - Average intake time per entrepreneur in hours
 * @param numberOfPrograms - Number of distinct programs offered
 * @param config - Optional configuration providing complexity weights and defaults; defaults to `ROI_CONFIG`
 * @returns A number between 0 and 1 where higher values indicate greater organizational complexity
 */
export function calculateComplexity(
  entrepreneursPerYear: number,
  avgIntakeTimeHours: number,
  numberOfPrograms: number,
  config = ROI_CONFIG
): number {
  const { COMPLEXITY_FACTORS } = config;

  // Normalize inputs to 0-1 scale for fair comparison
  const normalizedPrograms = Math.min(numberOfPrograms / 10, 1); // Cap at 10 programs
  const normalizedIntakeTime = Math.min(avgIntakeTimeHours / 8, 1); // Cap at 8 hours
  const normalizedEntrepreneurs = Math.min(entrepreneursPerYear / 1200, 1); // Cap at 1200 entrepreneurs per year

  // Calculate weighted complexity score
  const complexity =
    normalizedPrograms * COMPLEXITY_FACTORS.PROGRAMS_WEIGHT +
    normalizedIntakeTime * COMPLEXITY_FACTORS.INTAKE_TIME_WEIGHT +
    normalizedEntrepreneurs * COMPLEXITY_FACTORS.ENTREPRENEURS_WEIGHT;

  return Math.min(complexity, 1); // Cap at 1
}

/**
 * Estimate the required number of employees for an organization based on a normalized complexity score using logarithmic scaling.
 *
 * @param complexity - Normalized complexity between 0 and 1 (higher values indicate greater organizational complexity)
 * @param config - Optional ROI configuration to use for base and maximum employee bounds; defaults to `ROI_CONFIG`
 * @returns The estimated employee count, rounded to the nearest integer
 */
export function estimateEmployeeCount(complexity: number, config = ROI_CONFIG): number {
  const { BASE_EMPLOYEE_COUNT, MAX_EMPLOYEE_COUNT } = config;

  // Normalized logarithmic interpolation: complexity=0 maps to BASE, complexity=1 maps to MAX
  const scale = MAX_EMPLOYEE_COUNT - BASE_EMPLOYEE_COUNT;
  const normalizedLog = Math.log(1 + complexity * scale) / Math.log(1 + scale);
  const estimatedCount = BASE_EMPLOYEE_COUNT + normalizedLog * scale;

  return Math.round(estimatedCount);
}

/**
 * Compute the staff hourly rate from an organizational complexity score.
 *
 * Uses logarithmic scaling to interpolate between the configured base and maximum hourly rates.
 *
 * @param complexity - Complexity score in the range 0 to 1
 * @param config - Optional configuration object to override default rate bounds
 * @returns The estimated hourly rate rounded to the nearest integer
 */
export function calculateHourlyRate(complexity: number, config = ROI_CONFIG): number {
  const { BASE_STAFF_HOURLY_RATE, MAX_STAFF_HOURLY_RATE } = config;

  // Normalized logarithmic interpolation: complexity=0 maps to BASE, complexity=1 maps to MAX
  const scale = MAX_STAFF_HOURLY_RATE - BASE_STAFF_HOURLY_RATE;
  const normalizedLog = Math.log(1 + complexity * scale) / Math.log(1 + scale);
  const hourlyRate = BASE_STAFF_HOURLY_RATE + normalizedLog * scale;

  return Math.round(hourlyRate);
}

/**
 * Compute ROI and related organizational metrics from intake volume, intake time, and program count.
 *
 * @param entrepreneursPerYear - Number of entrepreneurs processed per year
 * @param avgIntakeTimeHours - Average intake time per entrepreneur in hours
 * @param numberOfPrograms - Number of programs offered
 * @param config - Optional configuration object overriding defaults
 * @returns An object containing:
 *  - staffHoursSaved: Yearly staff hours saved (rounded)
 *  - year1Savings: Year 1 monetary savings (savings - total cost including base + per submission) (rounded)
 *  - year2Savings: Year 2 monetary savings (savings - per submission cost only, with growth factored in) (rounded)
 *  - timeToPayback: Months required to pay back subscription cost (rounded to configured decimal places)
 *  - engagementIncrease: Estimated yearly engagement increase (rounded)
 *  - retentionIncrease: Estimated yearly retention increase (rounded)
 *  - estimatedEmployees: Estimated number of employees (integer)
 *  - hourlyRate: Estimated hourly staff rate (integer)
 *  - complexity: Normalized complexity score (0–1, rounded to two decimals)
 */
export function calculateROI(
  entrepreneursPerYear: number,
  avgIntakeTimeHours: number,
  numberOfPrograms: number,
  config = ROI_CONFIG
) {
  // Calculate organizational complexity
  const complexity = calculateComplexity(
    entrepreneursPerYear,
    avgIntakeTimeHours,
    numberOfPrograms,
    config
  );

  // Estimate employee count and hourly rate based on complexity
  const estimatedEmployees = estimateEmployeeCount(complexity, config);
  const hourlyRate = calculateHourlyRate(complexity, config);

  // Calculate staff hours saved per year (Year 1)
  const hoursPerEntrepreneur = avgIntakeTimeHours * config.TIME_REDUCTION_PERCENTAGE;
  const yearlyHoursSaved = entrepreneursPerYear * hoursPerEntrepreneur;

  // Calculate yearly savings using dynamic hourly rate (Year 1)
  const yearlySavings = yearlyHoursSaved * hourlyRate;

  // Calculate total Boost cost for Year 1 (yearly base + per submission cost)
  const totalBoostCostYear1 =
    config.BOOST_YEARLY_COST + entrepreneursPerYear * config.BOOST_PER_SUBMISSION_COST;

  // Calculate Year 1 savings (savings - total cost)
  const year1Savings = yearlySavings - totalBoostCostYear1;

  // Calculate Year 2 with growth factor
  const entrepreneursPerYearYear2 = entrepreneursPerYear * (1 + config.YEAR_2_GROWTH_FACTOR);
  const yearlyHoursSavedYear2 = entrepreneursPerYearYear2 * hoursPerEntrepreneur;
  const yearlySavingsYear2 = yearlyHoursSavedYear2 * hourlyRate;

  // Calculate Year 2 cost (only per submission cost, no base cost)
  const totalBoostCostYear2 = entrepreneursPerYearYear2 * config.BOOST_PER_SUBMISSION_COST;

  // Calculate Year 2 savings (savings - per submission cost only)
  const year2Savings = yearlySavingsYear2 - totalBoostCostYear2;

  const netMonthlySavings = year1Savings / 12;
  const timeToPayback =
    netMonthlySavings > 0 ? totalBoostCostYear1 / netMonthlySavings : Number.POSITIVE_INFINITY;

  // Calculate engagement and retention increases (factor in complexity)
  const engagementIncrease =
    entrepreneursPerYear * config.ENGAGEMENT_INCREASE_PERCENTAGE * (1 + complexity);
  const retentionIncrease =
    entrepreneursPerYear * config.RETENTION_INCREASE_PERCENTAGE * (1 + complexity);

  return {
    staffHoursSaved: Math.round(yearlyHoursSaved),
    year1Savings: Math.round(year1Savings),
    year2Savings: Math.round(year2Savings),
    timeToPayback:
      Math.round(timeToPayback * Math.pow(10, config.TIME_DECIMAL_PLACES)) /
      Math.pow(10, config.TIME_DECIMAL_PLACES),
    engagementIncrease: Math.round(engagementIncrease),
    retentionIncrease: Math.round(retentionIncrease),
    // Additional metrics for transparency
    estimatedEmployees,
    hourlyRate,
    complexity: Math.round(complexity * 100) / 100, // Round to 2 decimal places
  };
}

/**
 * Format a numeric amount as a currency string using the configured symbol and locale grouping.
 *
 * @param config - Optional configuration whose `CURRENCY_SYMBOL` is prefixed to the formatted amount
 * @returns The `amount` formatted with locale-based thousand separators and prefixed by `config.CURRENCY_SYMBOL`
 */
export function formatCurrency(amount: number, config = ROI_CONFIG): string {
  return `${config.CURRENCY_SYMBOL}${amount.toLocaleString()}`;
}

/**
 * Convert a fractional value to a localized percentage string for display.
 *
 * @param value - The fractional value to format (e.g., `0.25` for 25%).
 * @param decimalPlaces - Number of decimal places to include (defaults to `0`).
 * @returns The formatted percentage string (e.g., `"25%"` or `"25.0%"`).
 */
export function formatPercentage(value: number, decimalPlaces = 0): string {
  return `${(value * 100).toFixed(decimalPlaces)}%`;
}