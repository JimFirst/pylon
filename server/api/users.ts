import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { authenticate, AuthRequest } from '../middleware/auth';
import { requireSuperAdmin } from '../middleware/permissions';
import logger from '../utils/logger';
import { success, created, error, notFound, unauthorized, forbidden, serverError } from '../utils/response';
const router = Router();
interface CreateUserBody {
  username: string;
  password: string;
  name: string;
  email?: string;
  role?: string;
}
router.get('/', authenticate, async (_req: AuthRequest, res: Response) => {
  logger.info(`获取用户列表: ${_req.user?.username}`);
  const users = await User.find().select('-password');
  success(res, users);
});
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) {
    notFound(res, '用户不存在');
    return;
  }
  success(res, user);
});
router.post('/', authenticate, requireSuperAdmin, async (req: AuthRequest, res: Response) => {
  const { username, password, name, email, role } = req.body as CreateUserBody;
  logger.info(`创建用户: ${username}, 操作者: ${req.user?.username}`);
  const exists = await User.findOne({ username });
  if (exists) {
    logger.warn(`创建用户失败 - 用户名已存在: ${username}`);
    error(res, '用户名已存在');
    return;
  }
  const hashedPassword = await bcrypt.hash(password, 10);
  const user = new User({
    username,
    password: hashedPassword,
    name,
    email,
    role: role || 'member',
    createdBy: req.user!._id,
  });
  await user.save();
  logger.info(`创建用户成功: ${username}`);
  created(res, user, '创建成功');
});
router.put('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  const { name, email, status } = req.body;
  const userId = req.params.id;
  const isSelf = req.user!._id.toString() === userId;
  const isAdmin = req.user!.role === 'super_admin';
  if (!isSelf && !isAdmin) {
    logger.warn(`修改用户失败 - 权限不足: 用户${req.user?.username}尝试修改用户${userId}`);
    forbidden(res, '权限不足');
    return;
  }
  const update: Record<string, unknown> = { updatedAt: new Date() };
  if (name) update.name = name;
  if (email) update.email = email;
  if (status && isAdmin) update.status = status;
  const user = await User.findByIdAndUpdate(userId, update, { new: true }).select('-password');
  logger.info(`修改用户成功: ${userId}, 操作者: ${req.user?.username}`);
  success(res, user);
});
router.delete('/:id', authenticate, requireSuperAdmin, async (req: AuthRequest, res: Response) => {
  if (req.user!._id.toString() === req.params.id) {
    logger.warn(`删除用户失败 - 不能删除自己: ${req.user?.username}`);
    error(res, '不能删除自己');
    return;
  }
  await User.findByIdAndDelete(req.params.id);
  logger.info(`删除用户: ${req.params.id}, 操作者: ${req.user?.username}`);
  success(res, null, '删除成功');
});
router.put('/:id/password', authenticate, async (req: AuthRequest, res: Response) => {
  const { oldPassword, newPassword } = req.body;
  const userId = req.params.id;
  const isSelf = req.user!._id.toString() === userId;
  const isAdmin = req.user!.role === 'super_admin';
  if (!isSelf && !isAdmin) {
    forbidden(res, '权限不足');
    return;
  }
  if (isSelf) {
    const user = await User.findById(userId);
    const isMatch = await bcrypt.compare(oldPassword as string, user!.password);
    if (!isMatch) {
      logger.warn(`修改密码失败 - 原密码错误: ${req.user?.username}`);
      error(res, '原密码错误');
      return;
    }
  }
  const hashedPassword = await bcrypt.hash(newPassword as string, 10);
  await User.findByIdAndUpdate(userId, { password: hashedPassword });
  logger.info(`修改密码成功: ${req.user?.username}`);
  success(res, null, '密码修改成功');
});
export default router;