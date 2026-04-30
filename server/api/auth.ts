import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import { User } from "../models/User";
import { authenticate, generateToken, AuthRequest } from "../middleware/auth";
import logger from "../utils/logger";
import {
  success,
  created,
  error,
  unauthorized,
  serverError,
} from "../utils/response";
const router = Router();
interface LoginBody {
  username: string;
  password: string;
}
router.post("/login", async (req: Request, res: Response) => {
  const { username, password } = req.body as LoginBody;
  logger.info(`用户登录尝试: ${username}`);
  try {
    const user = await User.findOne({ username });
    if (!user) {
      logger.warn(`登录失败 - 用户不存在: ${username}`);
      unauthorized(res, "用户名或密码错误");
      return;
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      logger.warn(`登录失败 - 密码错误: ${username}`);
      unauthorized(res, "用户名或密码错误");
      return;
    }
    const token = generateToken(user._id.toString());
    logger.info(`用户登录成功: ${username}`);
    success(
      res,
      {
        token,
        user: {
          id: user._id,
          username: user.username,
          role: user.role,
          name: user.name,
        },
      },
      "登录成功",
    );
  } catch (err) {
    logger.error(`登录异常: ${username}`, err);
    serverError(res);
  }
});
router.post("/logout", authenticate, (_req: AuthRequest, res: Response) => {
  logger.info(`用户登出: ${_req.user?.username}`);
  success(res, null, "登出成功");
});
router.post("/refresh", authenticate, (req: AuthRequest, res: Response) => {
  const token = generateToken(req.user!._id.toString());
  success(res, { token });
});
export default router;
