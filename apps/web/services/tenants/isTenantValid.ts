import type { TenantPaymentCurrent } from "@boost/types";

/**
 * Validates if a tenant has valid access based on their plan and payment status.
 *
 * Rules:
 * - Free plan tenants are denied access
 * - Pilot plan tenants must be within their trial period
 * - All tenants must be within their current billing period (if set)
 *
 * @param tenant - The tenant to validate
 * @returns true if the tenant has valid access, false otherwise
 */
const isTenantValid = (tenant: TenantPaymentCurrent): boolean => {
  const now = new Date();

  if (tenant.state === "suspended") {
    return false;
  }

  // Block free plan tenants
  if (tenant.plan === "free") {
    return false;
  }

  // For pilot plan, ensure they are within trial period
  if (tenant.plan === "pilot") {
    if (tenant.trial_end && now > tenant.trial_end) {
      return false;
    }
  }

  // Check if current time is within the billing period
  if (tenant.current_period_start && tenant.current_period_end) {
    if (now < tenant.current_period_start || now > tenant.current_period_end) {
      return false;
    }
  }

  if (tenant.payment_status && !["active", "trialing"].includes(tenant.payment_status)) {
    return false;
  }

  return true;
};

export default isTenantValid;
