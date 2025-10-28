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
 * Calculate organizational complexity based on input parameters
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
 * Estimate number of employees based on organizational complexity using logarithmic growth
 */
export function estimateEmployeeCount(complexity: number, config = ROI_CONFIG): number {
  const { BASE_EMPLOYEE_COUNT, MAX_EMPLOYEE_COUNT } = config;

  // Logarithmic scaling: log(1 + complexity * (max - base)) + base
  const logScale = Math.log(1 + complexity * (MAX_EMPLOYEE_COUNT - BASE_EMPLOYEE_COUNT));
  const estimatedCount = BASE_EMPLOYEE_COUNT + logScale;

  return Math.round(estimatedCount);
}

/**
 * Calculate hourly rate based on organizational complexity using logarithmic growth
 */
export function calculateHourlyRate(complexity: number, config = ROI_CONFIG): number {
  const { BASE_STAFF_HOURLY_RATE, MAX_STAFF_HOURLY_RATE } = config;

  // Logarithmic scaling: log(1 + complexity * (max - base)) + base
  const logScale = Math.log(1 + complexity * (MAX_STAFF_HOURLY_RATE - BASE_STAFF_HOURLY_RATE));
  const hourlyRate = BASE_STAFF_HOURLY_RATE + logScale;

  return Math.round(hourlyRate);
}

/**
 * Calculate ROI metrics based on input parameters and configuration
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
 * Format currency values for display
 */
export function formatCurrency(amount: number, config = ROI_CONFIG): string {
  return `${config.CURRENCY_SYMBOL}${amount.toLocaleString()}`;
}

/**
 * Format percentage values for display
 */
export function formatPercentage(value: number, decimalPlaces = 0): string {
  return `${(value * 100).toFixed(decimalPlaces)}%`;
}
