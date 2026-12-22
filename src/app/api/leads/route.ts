import { z } from "zod";
import { prisma } from "../../../lib/prisma";
import { consumeLeadRateLimit } from "../../../lib/lead-rate-limit";

export const runtime = "nodejs";

const leadRequestSchema = z
  .object({
    email: z
      .string()
      .trim()
      .max(254)
      .email()
      .transform((email) => email.toLowerCase()),
    name: z
      .string()
      .trim()
      .max(120)
      .optional()
      .transform((name) => name || undefined),
    consent: z.literal(true),
    shareToken: z.uuid().optional(),
  })
  .strict();

const MAX_BODY_LENGTH = 16_384;

export async function POST(request: Request): Promise<Response> {
  try {
    if (!(await consumeLeadRateLimit(request.headers))) {
      return Response.json(
        { success: false, error: "Too many requests. Please try again later." },
        { status: 429 },
      );
    }

    const rawBody = await request.text();
    if (rawBody.length > MAX_BODY_LENGTH) {
      return Response.json(
        { success: false, error: "Invalid lead request." },
        { status: 400 },
      );
    }

    let body: unknown;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return Response.json(
        { success: false, error: "Malformed JSON request body." },
        { status: 400 },
      );
    }

    const parsed = leadRequestSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { success: false, error: "Invalid lead request." },
        { status: 400 },
      );
    }

    const { email, name, shareToken } = parsed.data;
    const consentedAt = new Date();
    let activeReport: { shareToken: string } | null = null;

    if (shareToken) {
      const report = await prisma.sharedReport.findUnique({
        where: { shareToken },
        select: { shareToken: true, expiresAt: true },
      });
      if (
        report &&
        (report.expiresAt === null || report.expiresAt > consentedAt)
      ) {
        activeReport = { shareToken: report.shareToken };
      }
    }

    const relation = activeReport
      ? { reports: { connect: { shareToken: activeReport.shareToken } } }
      : {};
    await prisma.lead.upsert({
      where: { email },
      create: {
        email,
        ...(name ? { name } : {}),
        consentedAt,
        ...relation,
      },
      update: {
        consentedAt,
        ...(name ? { name } : {}),
        ...relation,
      },
      select: { id: true },
    });

    return Response.json({ success: true }, { status: 200 });
  } catch {
    return Response.json(
      { success: false, error: "Unable to save your request right now." },
      { status: 500 },
    );
  }
}