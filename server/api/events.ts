import { Router, Request, Response } from "express";
import { Event } from "../models/Event";
import { authenticate, AuthRequest } from "../middleware/auth";
import { requireProjectAccess } from "../middleware/permissions";
import logger from "../utils/logger";
import { success } from "../utils/response";

const router = Router();

interface QueryParams {
  projectId?: string;
  appId?: string;
  eventType?: string;
  eventName?: string;
  startDate?: string;
  endDate?: string;
  page?: string;
  pageSize?: string;
}

router.get("/", authenticate, async (req: AuthRequest, res: Response) => {
  const {
    projectId,
    appId,
    eventType,
    eventName,
    startDate,
    endDate,
    page = "1",
    pageSize = "20",
  } = req.query as QueryParams;

  const query: Record<string, unknown> = {};

  if (projectId) query.projectId = projectId;
  if (appId) query.appId = appId;
  if (eventType) query.eventType = eventType;
  if (eventName) query.eventName = eventName;
  if (startDate || endDate) {
    query.timestamp = {};
    if (startDate)
      (query.timestamp as Record<string, Date>).$gte = new Date(startDate);
    if (endDate)
      (query.timestamp as Record<string, Date>).$lte = new Date(endDate);
  }

  const skip = (Number(page) - 1) * Number(pageSize);
  const [events, total] = await Promise.all([
    Event.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(pageSize)),
    Event.countDocuments(query),
  ]);

  logger.info(
    `查询事件列表: 用户${req.user?.username}, 过滤条件eventType=${eventType}, eventName=${eventName}, 结果数量${total}`,
  );
  success(res, {
    data: events,
    total,
    page: Number(page),
    pageSize: Number(pageSize),
  });
});

router.get("/trend", authenticate, async (req: AuthRequest, res: Response) => {
  const { projectId, days = "7" } = req.query;

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - Number(days));

  const match: Record<string, unknown> = { createdAt: { $gte: startDate } };
  if (projectId) match.projectId = projectId;

  const trend = await Event.aggregate([
    { $match: match },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
        count: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  logger.info(
    `查询事件趋势: 用户${req.user?.username}, 天数${days}, 数据点${trend.length}`,
  );
  success(res, trend);
});

router.get(
  "/export",
  authenticate,
  requireProjectAccess,
  async (req: AuthRequest, res: Response) => {
    const { projectId, startDate, endDate } = req.query;

    const query: Record<string, unknown> = {};
    if (projectId) query.projectId = projectId;
    if (startDate || endDate) {
      query.timestamp = {};
      if (startDate)
        (query.timestamp as Record<string, Date>).$gte = new Date(
          startDate as string,
        );
      if (endDate)
        (query.timestamp as Record<string, Date>).$lte = new Date(
          endDate as string,
        );
    }

    const events = await Event.find(query).sort({ createdAt: -1 }).limit(10000);

    logger.info(
      `导出事件: 用户${req.user?.username}, 项目${projectId}, 导出数量${events.length}`,
    );

    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=events.csv");

    const csv = ["时间,项目,事件类型,事件名称,页面,用户ID,数据"]
      .concat(
        events.map(
          (e) =>
            `${e.createdAt.toISOString()},${e.appId},${e.eventType},${e.eventName},${e.pageUrl},${e.userId || ""},${JSON.stringify(e.properties)}`,
        ),
      )
      .join("\n");

    res.send(csv);
  },
);

export default router;
