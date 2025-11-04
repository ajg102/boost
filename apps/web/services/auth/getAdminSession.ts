import { auth } from "auth";
import { AppError } from "models/error";

const getAdminSession = async () => {
  try {
    const session = await auth();
    if (!session || !session.user.isAdmin) {
      return AppError.unauthorized();
    }
    return session;
  } catch (error) {
    console.error("getAdminSession failed");
    return AppError.unauthorized();
  }
};

export default getAdminSession;
