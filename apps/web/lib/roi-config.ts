/**
 * ROI Calculator Configuration Constants
 *
 * These values can be adjusted to reflect current pricing, market rates,
 * and expected performance improvements for Boost implementation.
 */

export const ROI_CONFIG = {
  // Pricing Configuration
  BOOST_MONTHLY_COST: 10000, // Monthly cost of Boost subscription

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

  // Complexity Scaling Factors
  COMPLEXITY_FACTORS: {
    PROGRAMS_WEIGHT: 0.4, // Weight of number of programs in complexity
    INTAKE_TIME_WEIGHT: 0.3, // Weight of intake time in complexity
    ENTREPRENEURS_WEIGHT: 0.3, // Weight of entrepreneurs served in complexity
  },

  // Additional Configuration Options
  DEFAULT_VALUES: {
    ENTREPRENEURS_PER_MONTH: 50,
    AVG_INTAKE_TIME_HOURS: 4,
    NUMBER_OF_PROGRAMS: 5,
  },

  // Display Configuration
  CURRENCY_SYMBOL: "$",
  DECIMAL_PLACES: 0, // For displaying monetary values
  TIME_DECIMAL_PLACES: 1, // For displaying time values
} as const;

/**
 * Compute a normalized organizational complexity score from inputs.
 *
 * @param config - Optional configuration providing complexity weights and defaults; defaults to `ROI_CONFIG`.
 * @returns A complexity score between 0 and 1, where higher values indicate greater organizational complexity.
 */
export function calculateComplexity(
  entrepreneursPerMonth: number,
  avgIntakeTimeHours: number,
  numberOfPrograms: number,
  config = ROI_CONFIG
): number {
  const { COMPLEXITY_FACTORS } = config;

  // Normalize inputs to 0-1 scale for fair comparison
  const normalizedPrograms = Math.min(numberOfPrograms / 10, 1); // Cap at 10 programs
  const normalizedIntakeTime = Math.min(avgIntakeTimeHours / 8, 1); // Cap at 8 hours
  const normalizedEntrepreneurs = Math.min(entrepreneursPerMonth / 100, 1); // Cap at 100 entrepreneurs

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
 * @param entrepreneursPerMonth - Number of entrepreneurs processed per month
 * @param avgIntakeTimeHours - Average intake time per entrepreneur in hours
 * @param numberOfPrograms - Number of programs offered
 * @param config - Optional configuration object overriding defaults
 * @returns An object containing:
 *  - staffHoursSaved: Yearly staff hours saved (rounded)
 *  - yearlySavings: Yearly monetary savings based on estimated hourly rate (rounded)
 *  - timeToPayback: Months required to pay back subscription cost (rounded to configured decimal places)
 *  - engagementIncrease: Estimated monthly engagement increase (rounded)
 *  - retentionIncrease: Estimated monthly retention increase (rounded)
 *  - estimatedEmployees: Estimated number of employees (integer)
 *  - hourlyRate: Estimated hourly staff rate (integer)
 *  - complexity: Normalized complexity score (0–1, rounded to two decimals)
 */
export function calculateROI(
  entrepreneursPerMonth: number,
  avgIntakeTimeHours: number,
  numberOfPrograms: number,
  config = ROI_CONFIG
) {
  // Calculate organizational complexity
  const complexity = calculateComplexity(
    entrepreneursPerMonth,
    avgIntakeTimeHours,
    numberOfPrograms,
    config
  );

  // Estimate employee count and hourly rate based on complexity
  const estimatedEmployees = estimateEmployeeCount(complexity, config);
  const hourlyRate = calculateHourlyRate(complexity, config);

  // Calculate staff hours saved per month (factoring in program complexity)
  const hoursPerEntrepreneur = avgIntakeTimeHours * config.TIME_REDUCTION_PERCENTAGE;
  const monthlyHoursSaved = entrepreneursPerMonth * hoursPerEntrepreneur;
  const yearlyHoursSaved = monthlyHoursSaved * 12;

  // Calculate yearly savings using dynamic hourly rate
  const yearlySavings = yearlyHoursSaved * hourlyRate;

  // Calculate time to payback (in months)
  const monthlySavings = yearlySavings / 12;
  const timeToPayback = config.BOOST_MONTHLY_COST / monthlySavings;

  // Calculate engagement and retention increases (factor in complexity)
  const engagementIncrease =
    entrepreneursPerMonth * config.ENGAGEMENT_INCREASE_PERCENTAGE * (1 + complexity);
  const retentionIncrease =
    entrepreneursPerMonth * config.RETENTION_INCREASE_PERCENTAGE * (1 + complexity);

  return {
    staffHoursSaved: Math.round(yearlyHoursSaved),
    yearlySavings: Math.round(yearlySavings),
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
