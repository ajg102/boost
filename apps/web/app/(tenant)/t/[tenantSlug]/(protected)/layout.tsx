import { ThemeProvider } from "components/theme-provider";
import { AppError } from "models/error";
import { notFound } from "next/navigation";
import React from "react";
import getAdminSession from "services/auth/getAdminSession";

async function TenantProtectedLayout({ children }: { children: React.ReactNode }) {
  const maybeAdminSession = await getAdminSession();

  if (!maybeAdminSession || maybeAdminSession instanceof AppError) {
    return notFound();
  }
  return <ThemeProvider>{children}</ThemeProvider>;
}

export default TenantProtectedLayout;
