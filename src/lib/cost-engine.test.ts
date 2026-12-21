import { describe, it, expect } from "vitest";
import {
  calculateCost,
  calculateBatchCost,
  analyzeWorkload,
} from "./cost-engine";

describe("TokenWise Cost Engine", () => {
  const pricing = {
    name: "Test Model",
    inputPrice: 2,
    outputPrice: 8,
  };

  it("calculates input token cost correctly", () => {
    expect(calculateCost(1_000_000, 0, pricing)).toBe(2);
  });

  it("calculates output token cost correctly", () => {
    expect(calculateCost(0, 1_000_000, pricing)).toBe(8);
  });

  it("calculates combined token cost correctly", () => {
    expect(calculateCost(10_000_000, 2_000_000, pricing)).toBe(36);
  });

  it("calculates cached input tokens at the cached input price", () => {
    expect(
      calculateCost(
        1_000_000,
        0,
        { ...pricing, cachedInputPrice: 0.5 },
        400_000
      )
    ).toBe(1.4);
  });

  it("subtracts cached tokens from regular input tokens", () => {
    const result = calculateCost(
      1_000_000,
      1_000_000,
      { ...pricing, cachedInputPrice: 0.5 },
      400_000
    );

    expect(result).toBe(9.4);
  });

  it("preserves regular input pricing when cached tokens are zero", () => {
    expect(
      calculateCost(
        1_000_000,
        0,
        { ...pricing, cachedInputPrice: 0.5 },
        0
      )
    ).toBe(2);
  });

  it("rejects cached tokens exceeding total input tokens", () => {
    expect(() => calculateCost(100, 0, pricing, 101)).toThrow(
      "Cached input tokens cannot exceed total input tokens."
    );
  });

  it("rejects negative cached token counts", () => {
    expect(() => calculateCost(100, 0, pricing, -1)).toThrow(
      "Token counts must be non-negative safe integers."
    );
  });

  it("rejects fractional cached token counts", () => {
    expect(() => calculateCost(100, 0, pricing, 10.5)).toThrow(
      "Token counts must be non-negative safe integers."
    );
  });

  it("rejects cached tokens when the model has no cached input price", () => {
    expect(() => calculateCost(100, 0, pricing, 10)).toThrow(
      "Cached input tokens require a cached input price."
    );
  });

  it("returns zero when token usage is zero", () => {
    expect(calculateCost(0, 0, pricing)).toBe(0);
  });

  it("calculates optimization savings correctly", () => {
    const result = analyzeWorkload(
      {
        model: pricing,
        monthlyInputTokens: 10_000_000,
        monthlyOutputTokens: 2_000_000,
      },
      {
        name: "Cheaper Model",
        inputPrice: 1,
        outputPrice: 4,
      }
    );

    expect(result.currentCost).toBe(36);
    expect(result.optimizedCost).toBe(18);
    expect(result.monthlySavings).toBe(18);
    expect(result.savingsPercentage).toBe(50);
  });

  it("rejects negative token counts", () => {
    expect(() => calculateCost(-100, 0, pricing))
      .toThrow("Token counts must be non-negative safe integers.");
  });

  it("rejects fractional token counts", () => {
    expect(() => calculateCost(10.5, 0, pricing))
      .toThrow("Token counts must be non-negative safe integers.");
  });

  it("rejects negative model prices", () => {
    expect(() =>
      calculateCost(1000, 0, {
        name: "Invalid Model",
        inputPrice: -2,
        outputPrice: 8,
      })
    ).toThrow("Invalid model pricing.");
  });

  it("handles a more expensive alternative without hiding the loss", () => {
    const result = analyzeWorkload(
      {
        model: pricing,
        monthlyInputTokens: 1_000_000,
        monthlyOutputTokens: 0,
      },
      {
        name: "Expensive Model",
        inputPrice: 4,
        outputPrice: 10,
      }
    );

    expect(result.monthlySavings).toBe(-2);
    expect(result.savingsPercentage).toBe(-100);
  });

  it("handles zero baseline cost safely", () => {
    const result = analyzeWorkload(
      {
        model: {
          name: "Free Model",
          inputPrice: 0,
          outputPrice: 0,
        },
        monthlyInputTokens: 1000,
        monthlyOutputTokens: 0,
      },
      {
        name: "Another Model",
        inputPrice: 2,
        outputPrice: 0,
      }
    );

    expect(result.currentCost).toBe(0);
    expect(result.monthlySavings).toBe(-0.002);
    expect(result.savingsPercentage).toBe(0);
  });

  it("calculates batch input and output costs using explicit batch prices", () => {
    expect(
      calculateBatchCost(
        1_000_000,
        1_000_000,
        {
          name: "Batch Model",
          inputPrice: 2,
          outputPrice: 8,
          batchInputPrice: 1,
          batchOutputPrice: 4,
        }
      )
    ).toBe(5);
  });

  it("rejects batch calculations when batch prices are missing", () => {
    expect(() =>
      calculateBatchCost(1_000_000, 1_000_000, pricing)
    ).toThrow("Batch pricing requires batch input and output prices.");
  });

  it("rejects invalid batch prices", () => {
    expect(() =>
      calculateBatchCost(1_000_000, 0, {
        name: "Invalid Batch Model",
        inputPrice: 2,
        outputPrice: 8,
        batchInputPrice: -1,
        batchOutputPrice: 4,
      })
    ).toThrow("Invalid model pricing.");
  });

  it("rejects invalid batch output and cached batch prices", () => {
    expect(() =>
      calculateBatchCost(1_000_000, 0, {
        name: "Invalid Batch Output",
        inputPrice: 2,
        outputPrice: 8,
        batchInputPrice: 1,
        batchOutputPrice: -4,
      })
    ).toThrow("Invalid model pricing.");

    expect(() =>
      calculateBatchCost(1_000_000, 0, {
        name: "Invalid Batch Cached Price",
        inputPrice: 2,
        outputPrice: 8,
        batchInputPrice: 1,
        batchOutputPrice: 4,
        batchCachedInputPrice: -0.5,
      })
    ).toThrow("Invalid model pricing.");
  });

  it("calculates batch cached input with explicitly supplied batch cached pricing", () => {
    expect(
      calculateBatchCost(
        1_000_000,
        1_000_000,
        {
          name: "Batch Cached Model",
          inputPrice: 2,
          outputPrice: 8,
          batchInputPrice: 1,
          batchOutputPrice: 4,
          batchCachedInputPrice: 0.5,
        },
        400_000
      )
    ).toBe(4.8);
  });

  it("rejects batch cached tokens when batch cached pricing is missing", () => {
    expect(() =>
      calculateBatchCost(
        1_000_000,
        0,
        {
          name: "No Batch Cache",
          inputPrice: 2,
          outputPrice: 8,
          batchInputPrice: 1,
          batchOutputPrice: 4,
        },
        100_000
      )
    ).toThrow("Cached input tokens require batch cached input pricing.");
  });

  it("returns zero for zero batch usage", () => {
    expect(
      calculateBatchCost(0, 0, {
        name: "Zero Batch Model",
        inputPrice: 2,
        outputPrice: 8,
        batchInputPrice: 1,
        batchOutputPrice: 4,
      })
    ).toBe(0);
  });

  it("rejects batch cached tokens exceeding total input", () => {
    expect(() =>
      calculateBatchCost(
        100,
        0,
        {
          name: "Batch Cache Limit",
          inputPrice: 2,
          outputPrice: 8,
          batchInputPrice: 1,
          batchOutputPrice: 4,
          batchCachedInputPrice: 0.5,
        },
        101
      )
    ).toThrow("Cached input tokens cannot exceed total input tokens.");
  });

  it("preserves standard pricing when batch calculations are not used", () => {
    expect(calculateCost(1_000_000, 1_000_000, pricing)).toBe(10);
  });

  it("rejects negative and fractional batch token counts", () => {
    const batchPricing = {
      name: "Batch Token Validation",
      inputPrice: 2,
      outputPrice: 8,
      batchInputPrice: 1,
      batchOutputPrice: 4,
    };

    expect(() => calculateBatchCost(-1, 0, batchPricing)).toThrow(
      "Token counts must be non-negative safe integers."
    );
    expect(() => calculateBatchCost(10.5, 0, batchPricing)).toThrow(
      "Token counts must be non-negative safe integers."
    );
  });
});
