export const DEFAULT_COMMITMENT_DISCOUNT = 0.20;

export interface CommitmentPricingResult {
  listPriceMonthlyCost: number;
  discountRate: number;
  monthlyDiscount: number;
  committedMonthlyCost: number;
  annualSavings: number;
}

export function applyCommittedCapacityDiscount(
  monthlyListPriceCost: number,
  discountRate = DEFAULT_COMMITMENT_DISCOUNT
): CommitmentPricingResult {
  // Validate monthly cost.
  if (
    !Number.isFinite(monthlyListPriceCost) ||
    monthlyListPriceCost < 0
  ) {
    throw new Error(
      "Monthly list-price cost must be a non-negative finite number."
    );
  }

  // Validate discount rate.
  if (
    !Number.isFinite(discountRate) ||
    discountRate < 0 ||
    discountRate > 1
  ) {
    throw new Error(
      "Discount rate must be between 0 and 1."
    );
  }

  const monthlyDiscount =
    monthlyListPriceCost * discountRate;

  const committedMonthlyCost =
    monthlyListPriceCost - monthlyDiscount;

  const annualSavings = monthlyDiscount * 12;

  if (
    !Number.isFinite(monthlyDiscount) ||
    !Number.isFinite(committedMonthlyCost) ||
    !Number.isFinite(annualSavings)
  ) {
    throw new Error(
      "Committed-capacity calculation produced a non-finite result."
    );
  }

  return {
    listPriceMonthlyCost: monthlyListPriceCost,
    discountRate,
    monthlyDiscount,
    committedMonthlyCost,
    annualSavings,
  };
}