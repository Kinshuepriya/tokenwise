
import { describe, expect, it } from "vitest";
import {
  applyCommittedCapacityDiscount,
  DEFAULT_COMMITMENT_DISCOUNT,
} from "./commitment-pricing";

describe("applyCommittedCapacityDiscount", () => {
  it("applies the default 20% discount", () => {
    const result = applyCommittedCapacityDiscount(1000);

    expect(result.listPriceMonthlyCost).toBe(1000);
    expect(result.discountRate).toBe(0.2);
    expect(result.monthlyDiscount).toBe(200);
    expect(result.committedMonthlyCost).toBe(800);
    expect(result.annualSavings).toBe(2400);
  });

  it("uses the exported default discount constant", () => {
    expect(DEFAULT_COMMITMENT_DISCOUNT).toBe(0.2);
  });

  it("supports a custom discount rate", () => {
    const result = applyCommittedCapacityDiscount(1000, 0.1);

    expect(result.monthlyDiscount).toBe(100);
    expect(result.committedMonthlyCost).toBe(900);
    expect(result.annualSavings).toBe(1200);
  });

  it("handles zero monthly cost", () => {
    const result = applyCommittedCapacityDiscount(0);

    expect(result.monthlyDiscount).toBe(0);
    expect(result.committedMonthlyCost).toBe(0);
    expect(result.annualSavings).toBe(0);
  });

  it("handles a zero discount", () => {
    const result = applyCommittedCapacityDiscount(1000, 0);

    expect(result.monthlyDiscount).toBe(0);
    expect(result.committedMonthlyCost).toBe(1000);
    expect(result.annualSavings).toBe(0);
  });

  it("handles a 100% discount", () => {
    const result = applyCommittedCapacityDiscount(1000, 1);

    expect(result.monthlyDiscount).toBe(1000);
    expect(result.committedMonthlyCost).toBe(0);
    expect(result.annualSavings).toBe(12000);
  });

  it("rejects negative monthly cost", () => {
    expect(() => applyCommittedCapacityDiscount(-100)).toThrow(
      "Monthly list-price cost must be a non-negative finite number."
    );
  });

  it("rejects non-finite monthly cost", () => {
    expect(() => applyCommittedCapacityDiscount(NaN)).toThrow();
    expect(() => applyCommittedCapacityDiscount(Infinity)).toThrow();
  });

  it("rejects negative discount rates", () => {
    expect(() => applyCommittedCapacityDiscount(1000, -0.1)).toThrow(
      "Discount rate must be between 0 and 1."
    );
  });

  it("rejects discount rates above 100%", () => {
    expect(() => applyCommittedCapacityDiscount(1000, 1.1)).toThrow(
      "Discount rate must be between 0 and 1."
    );
  });

  it("rejects non-finite discount rates", () => {
    expect(() => applyCommittedCapacityDiscount(1000, NaN)).toThrow();
    expect(() => applyCommittedCapacityDiscount(1000, Infinity)).toThrow();
  });

  it("rejects calculations that produce non-finite results", () => {
    expect(() =>
      applyCommittedCapacityDiscount(Number.MAX_VALUE, 0.2)
    ).toThrow(
      "Committed-capacity calculation produced a non-finite result."
    );
  });
});
