import { Router, Response } from "express";
import { Project } from "../models/Project";
import { User } from "../models/User";
import { Event } from "../models/Event";
import { authenticate, AuthRequest } from "../middleware/auth";
import {
  requireProjectAdmin,
  requireProjectAccess,
} from "../middleware/permissions";
import logger from "../utils/logger";
import { success, created, error, notFound } from "../utils/response";

const router = Router();

interface CreateProjectBody {
  name: string;
  description?: string;
}

interface AddMemberBody {
  userId: string;
  role?: string;
}

router.get("/", authenticate, async (req: AuthRequest, res: Response) => {
  let projects;

  if (req.user!.role === "super_admin") {
    projects = await Project.find();
  } else {
    projects = await Project.find({
      "members.user": req.user!._id,
    });
  }
  logger.info(
    `获取项目列表: 用户${req.user?.username}, 数量${projects.length}`,
  );
  success(res, projects);
});

router.post("/", authenticate, async (req: AuthRequest, res: Response) => {
  const { name, description } = req.body as CreateProjectBody;

  const appId = Math.random().toString(36).substring(2, 10);
  const appSecret = Math.random().toString(36).substring(2, 20);

  const project = new Project({
    name,
    description,
    appId,
    appSecret,
    members: [{ user: req.user!._id, role: "admin" }],
    createdBy: req.user!._id,
  });

  await project.save();

  await User.findByIdAndUpdate(req.user!._id, {
    $push: { projects: project._id },
  });

  logger.info(
    `创建项目: ${name}, AppId: ${appId}, 创建者: ${req.user?.username}`,
  );
  created(res, project, "创建成功");
});

router.get(
  "/:id",
  authenticate,
  requireProjectAccess,
  async (req: AuthRequest, res: Response) => {
    const project = await Project.findById(req.params.id).populate(
      "members.user",
      "username name",
    );
    success(res, project);
  },
);

router.put(
  "/:id",
  authenticate,
  requireProjectAdmin,
  async (req: AuthRequest, res: Response) => {
    const { name, description, status } = req.body;
    const { id } = req.params;

    const update: Record<string, unknown> = { updatedAt: new Date() };
    if (name) update.name = name;
    if (description) update.description = description;
    if (status) update.status = status;

    const project = await Project.findByIdAndUpdate(id, update, { new: true });
    logger.info(
      `更新项目: ${id}, 名称: ${name}, 操作者: ${req.user?.username}`,
    );
    success(res, project);
  },
);

router.delete(
  "/:id",
  authenticate,
  requireProjectAdmin,
  async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    await Project.findByIdAndDelete(id);
    logger.info(`删除项目: ${id}, 操作者: ${req.user?.username}`);
    success(res, null, "删除成功");
  },
);

router.get(
  "/:id/config",
  authenticate,
  requireProjectAccess,
  async (req: AuthRequest, res: Response) => {
    const project = await Project.findById(req.params.id);
    success(res, project?.config);
  },
);

router.put(
  "/:id/config",
  authenticate,
  requireProjectAdmin,
  async (req: AuthRequest, res: Response) => {
    const config = req.body;
    const { id } = req.params;

    const project = await Project.findByIdAndUpdate(
      id,
      { config, updatedAt: new Date() },
      { new: true },
    );

    logger.info(`更新项目配置: ${id}, 操作者: ${req.user?.username}`);
    success(res, project?.config);
  },
);

router.get(
  "/:id/members",
  authenticate,
  requireProjectAccess,
  async (req: AuthRequest, res: Response) => {
    const project = await Project.findById(req.params.id).populate(
      "members.user",
      "username name email",
    );
    success(res, project?.members);
  },
);

router.post(
  "/:id/members",
  authenticate,
  requireProjectAdmin,
  async (req: AuthRequest, res: Response) => {
    const { userId, role = "member" } = req.body as AddMemberBody;
    const { id } = req.params;

    const user = await User.findById(userId);
    if (!user) {
      logger.warn(`添加项目成员失败 - 用户不存在: ${userId}`);
      notFound(res, "用户不存在");
      return;
    }

    const project = await Project.findById(id);
    const exists = project?.members.some(
      (member) => member.user.toString() === userId,
    );
    if (exists) {
      logger.warn(`添加项目成员失败 - 用户已在项目中: ${userId}`);
      error(res, "用户已在项目中", 1, 400);
      return;
    }

    const mongoose = require("mongoose");
    project!.members.push({
      user: new mongoose.Types.ObjectId(userId),
      role: role as "admin" | "member",
    });
    await project!.save();

    await User.findByIdAndUpdate(userId, {
      $addToSet: { projects: id },
    });

    logger.info(
      `添加项目成员: 项目${id}, 用户${userId}, 角色${role}, 操作者: ${req.user?.username}`,
    );
    success(res, project?.members);
  },
);

router.delete(
  "/:id/members/:userId",
  authenticate,
  requireProjectAdmin,
  async (req: AuthRequest, res: Response) => {
    const { id, userId } = req.params;

    const project = await Project.findByIdAndUpdate(
      id,
      { $pull: { members: { user: userId } } },
      { new: true },
    );

    await User.findByIdAndUpdate(userId, {
      $pull: { projects: id },
    });

    logger.info(
      `移除项目成员: 项目${id}, 用户${userId}, 操作者: ${req.user?.username}`,
    );
    success(res, project?.members);
  },
);

router.put(
  "/:id/members/:userId",
  authenticate,
  requireProjectAdmin,
  async (req: AuthRequest, res: Response) => {
    const { role } = req.body;
    const { id, userId } = req.params;

    const project = await Project.findById(id);
    const member = project?.members.find((m) => m.user.toString() === userId);
    if (member) {
      member.role = role as "admin" | "member";
    }

    await project?.save();
    logger.info(
      `修改项目成员角色: 项目${id}, 用户${userId}, 新角色${role}, 操作者: ${req.user?.username}`,
    );
    res.json(project?.members);
  },
);

router.get(
  "/:id/stats",
  authenticate,
  requireProjectAccess,
  async (req: AuthRequest, res: Response) => {
    const { id } = req.params;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [totalEvents, todayEvents, uniqueUsers] = await Promise.all([
      Event.countDocuments({ projectId: id }),
      Event.countDocuments({ projectId: id, createdAt: { $gte: today } }),
      Event.distinct("userId", { projectId: id, userId: { $ne: null } }),
    ]);

    logger.info(
      `获取项目统计: 项目${id}, 总事件${totalEvents}, 今日事件${todayEvents}, 用户数${uniqueUsers.length}`,
    );
    success(res, {
      totalEvents,
      todayEvents,
      userCount: uniqueUsers.length,
    });
  },
);

export default router;
