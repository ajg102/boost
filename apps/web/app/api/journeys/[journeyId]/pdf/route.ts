import { JourneySession, knex } from "@boost/db";
import { auth } from "auth";
import { AppError } from "models/error";
import { NextRequest, NextResponse } from "next/server";
import { generateAndUploadPDF } from "services/pdf/generatePdf";
import { getPDFPresignedUrl } from "services/pdf/getDownloadUrl";
import getPdfData from "services/pdf/getPdfData";

/**
 * Generate a personalized journey PDF for the specified session and return it or redirect to an existing presigned URL.
 *
 * Resolves the tenant, validates that the session belongs to that tenant, fetches all data required to render the journey,
 * attempts to redirect to a presigned S3 PDF URL if available, and otherwise renders the PDF on-the-fly using the tenant's theme.
 *
 * @param req - Incoming Next.js request used to resolve tenant and cookies
 * @param params - A Promise resolving to an object with `journeyId`
 * @returns A NextResponse that redirects to a presigned PDF URL if available, or contains the generated PDF with appropriate headers; on failure, a JSON NextResponse with an error payload
 */
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ journeyId: string }> }
) {
  try {
    const { journeyId } = await params;
    const session = await auth();
    if (!session) {
      return AppError.badRequest("No session found").toResponse();
    }
    const db = knex();

    const journeySession = await db<JourneySession>("journey_session")
      .where("id", journeyId)
      .where("user_id", session.user.id)
      .first();

    if (!journeySession || journeySession.status !== "completed") {
      return AppError.notFound("Journey session not found or not completed").toResponse();
    }

    const pdfUrlResult = await getPDFPresignedUrl({
      journeySessionId: journeySession.id,
      expiresIn: 3600,
    });
    if (pdfUrlResult.success && pdfUrlResult.url) {
      return NextResponse.json({ url: pdfUrlResult.url }, { status: 302 });
    }

    const pdfData = await getPdfData(journeySession.id, journeySession.tenant_id);

    const pdf = await generateAndUploadPDF(pdfData);

    if (!pdf.success || !pdf.pdfBuffer) {
      return AppError.internal("error generating PDF").toResponse();
    }

    return new NextResponse(pdf.pdfBuffer as any, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="business-journey-${journeySession.id.slice(
          0,
          8
        )}.pdf"`,
        "Cache-Control": "no-store, private, max-age=0",
        Pragma: "no-cache",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Error in PDF generation route:", error);
    return AppError.internal("error generating PDF").toResponse();
  }
}

export async function HEAD() {
  return new Response(null, { status: 200, headers: { "cache-control": "no-store" } });
}
