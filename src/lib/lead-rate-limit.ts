import "server-only";

import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { prisma } from "./prisma";

const LIMIT = 10;
const GLOBAL_BUCKET = "unattributed-client";

function clientAddress(headers: Headers): string {
  const configuredHeader = process.env.LEAD_RATE_LIMIT_IP_HEADER?.trim().toLowerCase();
  if (!configuredHeader || !/^[a-z0-9-]+$/.test(configuredHeader)) {
    return GLOBAL_BUCKET;
  }

  const value = headers.get(configuredHeader)?.trim();
  // Only accept one address. Forwarded address lists are ambiguous and may be spoofed.
  return value && isIP(value) ? value : GLOBAL_BUCKET;
}

export async function consumeLeadRateLimit(
  headers: Headers,
  scope: "lead" | "intake" = "lead",
): Promise<boolean> {
  const secret = process.env.LEAD_RATE_LIMIT_HASH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("Lead rate-limit hashing is not configured.");
  }

  const bucketKey = createHmac("sha256", secret)
    .update(scope === "lead" ? clientAddress(headers) : `${scope}:${clientAddress(headers)}`)
    .digest("hex");

  const [bucket] = await prisma.$queryRaw<Array<{ requestCount: number }>>`
    INSERT INTO "LeadRateLimit" ("bucketKey", "windowStartedAt", "requestCount")
    VALUES (
      ${bucketKey},
      to_timestamp(floor(extract(epoch FROM CURRENT_TIMESTAMP) / 900) * 900),
      1
    )
    ON CONFLICT ("bucketKey") DO UPDATE SET
      "windowStartedAt" = CASE
        WHEN "LeadRateLimit"."windowStartedAt" <=
          to_timestamp(floor(extract(epoch FROM CURRENT_TIMESTAMP) / 900) * 900)
          - INTERVAL '15 minutes'
        THEN to_timestamp(floor(extract(epoch FROM CURRENT_TIMESTAMP) / 900) * 900)
        ELSE "LeadRateLimit"."windowStartedAt"
      END,
      "requestCount" = CASE
        WHEN "LeadRateLimit"."windowStartedAt" <=
          to_timestamp(floor(extract(epoch FROM CURRENT_TIMESTAMP) / 900) * 900)
          - INTERVAL '15 minutes'
        THEN 1
        ELSE "LeadRateLimit"."requestCount" + 1
      END
    RETURNING "requestCount"
  `;

  await prisma.$executeRaw`
    DELETE FROM "LeadRateLimit"
    WHERE "windowStartedAt" <=
      to_timestamp(floor(extract(epoch FROM CURRENT_TIMESTAMP) / 900) * 900)
      - INTERVAL '15 minutes'
  `;

  return bucket.requestCount <= LIMIT;
}