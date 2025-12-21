import { appEnvSchema } from "@boost/config/web";
import {
  FormAnswer,
  JourneyMilestone,
  JourneyRecommendation,
  JourneySessionId,
  JourneyTodo,
  ProgramVersion,
  Tenant,
  TenantBrand,
} from "@boost/types";
import { pdf } from "@react-pdf/renderer";
import { JourneyPDFDocument } from "components/pdf/journey-pdf";
import { tenantToTheme } from "lib/theme-config";
import { uploadToS3 } from "services/aws/s3";

type GenerateAndUploadPDFParams = {
  formAnswers: Pick<
    FormAnswer,
    "field_label_snapshot" | "value_json" | "field_type" | "question_key" | "option_key"
  >[];
  recommendations: JourneyRecommendation[];
  todos: JourneyTodo[];
  milestones: JourneyMilestone[];
  programs: ProgramVersion[];
  tenant: Tenant;
  tenantBrand?: TenantBrand;
  journeySessionId: JourneySessionId;
};

/**
 * Generate a PDF for a journey from the provided data and upload it to S3.
 *
 * @param params - Input payload containing `formAnswers`, `recommendations`, `todos`, `milestones`, `programs`, `tenant`, optional `tenantBrand`, and `journeySessionId` used to build the PDF content and S3 key/filename.
 * @returns `success` is `true` and includes `s3Key` and `pdfBuffer` when the PDF was generated and uploaded successfully; otherwise `success` is `false` and `error` contains an error message.
 */
export async function generateAndUploadPDF(
  params: GenerateAndUploadPDFParams
): Promise<{ success: boolean; s3Key?: string; error?: string; pdfBuffer?: Buffer }> {
  try {
    const {
      formAnswers,
      recommendations,
      todos,
      milestones,
      programs,
      tenant,
      tenantBrand,
      journeySessionId,
    } = params;

    // Get tenant theme and override fonts to use system fonts
    const theme = tenantToTheme(tenant, tenantBrand || null);
    const pdfTheme = {
      ...theme,
      headingFont: "Helvetica",
      bodyFont: "Helvetica",
    };

    // Generate PDF document using the component
    const pdfDocument = JourneyPDFDocument({
      recommendations,
      todos,
      milestones,
      formAnswers,
      programs,
      tenant,
      theme: pdfTheme,
    });

    // Generate PDF buffer
    const pdfBlob = await pdf(pdfDocument).toBlob();
    const pdfBuffer = Buffer.from(await pdfBlob.arrayBuffer());

    // Upload to S3
    const s3Key = `journeys/${journeySessionId}/results.pdf`;
    const bucketName = appEnvSchema.ASSETS_BUCKET_NAME;
    const uploadResult = await uploadToS3({
      bucketName,
      key: s3Key,
      body: pdfBuffer,
      contentType: "application/pdf",
      contentDisposition: `attachment; filename="business-journey-${journeySessionId.slice(
        0,
        8
      )}.pdf"`,
    });

    if (!uploadResult.success) {
      throw new Error(uploadResult.error || "S3 upload failed");
    }

    return { success: true, s3Key, pdfBuffer };
  } catch (error) {
    console.error("PDF generation and upload error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
