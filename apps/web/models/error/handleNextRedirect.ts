const handleNextRedirect = async (e: unknown) => {
  // Detect Next.js control-flow errors by inspecting the digest property
  if (
    e &&
    typeof e === "object" &&
    typeof (e as any).digest === "string" &&
    (((e as any).digest as string).startsWith("NEXT_REDIRECT") ||
      ((e as any).digest as string).startsWith("NEXT_NOT_FOUND"))
  ) {
    throw e;
  }
};

export default handleNextRedirect;
