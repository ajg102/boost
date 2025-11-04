const handleNextRedirect = async (e: unknown) => {
  try {
    const mod = await import("next/dist/client/components/redirect");
    if ((mod as any).isRedirectError?.(e)) {
      throw e;
    }
  } catch {}
  try {
    const mod = await import("next/dist/client/components/not-found");
    if ((mod as any).isNotFoundError?.(e)) {
      throw e;
    }
  } catch {}
};

export default handleNextRedirect;
