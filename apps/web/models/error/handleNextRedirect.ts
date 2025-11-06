const handleNextRedirect = async (e: unknown): Promise<{ isRedirect: boolean; error: unknown }> => {
  // Detect Next.js control-flow errors by inspecting the digest property
  const isRedirect =
    e &&
    typeof e === "object" &&
    typeof (e as any).digest === "string" &&
    (((e as any).digest as string).startsWith("NEXT_REDIRECT") ||
      ((e as any).digest as string).startsWith("NEXT_NOT_FOUND"));

  return { isRedirect: !!isRedirect, error: e };
};

export default handleNextRedirect;
