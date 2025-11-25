import { appEnvSchema } from "@boost/config/web";

const getRedirectUri = () => {
  if (appEnvSchema.APP_ENV === "local") {
    return `http://lvh.me:3000/api/integrations/monday`;
  }
  return `https://${appEnvSchema.NEXT_PUBLIC_APEX_DOMAIN}/api/integrations/monday`;
};

export default getRedirectUri;
