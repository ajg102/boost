import { appEnvSchema } from "@boost/config/web";

const getReturnUrl = (tenantSlug: string) => {
  const isLocal = appEnvSchema.APP_ENV === "local";
  const baseUrl = isLocal
    ? `http://${tenantSlug}.lvh.me:3000`
    : `https://${tenantSlug}.${appEnvSchema.NEXT_PUBLIC_APEX_DOMAIN}`;

  return `${baseUrl}/dashboard/integrations`;
};

export default getReturnUrl;
