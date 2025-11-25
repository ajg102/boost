import Handlebars from "handlebars";

const instance = Handlebars.create();

instance.registerHelper("json", (context) => {
  try {
    const jsonString = JSON.stringify(context);
    const safeString = new Handlebars.SafeString(jsonString);
    return safeString;
  } catch (error) {
    return context;
  }
});

export default instance;
