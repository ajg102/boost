import { OpenFgaDao } from "@boost/openfga";
import { auth } from "auth";
import { AppError } from "models/error";

const getAdminSession = async () => {
  try {
    const session = await auth();
    if (!session || !session.user.isAdmin) {
      return AppError.unauthorized();
    }
    const openfga = new OpenFgaDao();
    const allowed = await openfga.check({
      user: `user:${session.user.id}`,
      relation: "super_admin",
      object: "system:root",
    });
    if (!allowed) {
      return AppError.unauthorized();
    }
    return session;
  } catch (error) {
    console.error(error);
    console.error("getAdminSession failed");
    return AppError.unauthorized();
  }
};

export default getAdminSession;
