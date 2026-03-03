import { AppError } from "models/error";
import { ErrorCode } from "models/error/types";

export default async function ErrorPage({
  searchParams,
}: {
  searchParams: Promise<{ error: string }>;
}) {
  const { error } = await searchParams;
  if (error) {
    throw new AppError({
      code: ErrorCode.INTERNAL,
      message: "An error occurred",
      safeMessage: error,
      tags: { source: "error-page" },
    });
  }
  return null;
}
