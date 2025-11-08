const getClientBaseUrl = () => {
  switch (process.env.NEXT_PUBLIC_APP_ENV as "dev" | "stg" | "prod" | "local") {
    case "local":
      return "http://lvh.me:3000";
    case "prod":
      return "https://getboost.tech";
    case "stg":
      return "https://staging.getboost.tech";
    case "dev":
      return "https://dev.getboost.tech";
    default:
      return window.location.origin;
  }
};

export default getClientBaseUrl;
