import { getPublicSharedReport } from "../../../../lib/shared-reports";

export const runtime = "nodejs";

export async function GET(
  _request: Request,
  context: { params: Promise<{ shareToken: string }> },
): Promise<Response> {
  const { shareToken } = await context.params;

  try {
    const report = await getPublicSharedReport(shareToken);
    if (!report) {
      return Response.json(
        { success: false, error: "Report not found or expired." },
        { status: 404 },
      );
    }

    return Response.json({ success: true, report });
  } catch {
    return Response.json(
      { success: false, error: "Unable to load report right now." },
      { status: 500 },
    );
  }
}
