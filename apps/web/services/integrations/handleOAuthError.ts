import { redirect } from "next/navigation";

export const handleOauthError = (hostname: string, error: string) => {
  const url = new URL(hostname);
  url.searchParams.set("error", error);
  return redirect(url.toString());
};
