import { Router, Request, Response } from "express";
import { Event } from "../models/Event";
import { Project } from "../models/Project";
import logger from "../utils/logger";
import { success, error } from "../utils/response";

const router = Router();

interface TrackData {
  appId: string;
  eventType: string;
  eventName?: string;
  pageUrl?: string;
  properties?: Record<string, unknown>;
  userId?: string;
  sessionId?: string;
  deviceInfo?: Record<string, unknown>;
  timestamp?: string;
}

interface BatchTrackData {
  appId: string;
  anonymousId?: string;
  userId?: string;
  sessionId?: string;
  events: Array<{
    event: string;
    type: string;
    properties?: Record<string, unknown>;
    metrics?: Record<string, number>;
    error?: Record<string, unknown>;
  }>;
  timestamp?: number;
}

router.post("/", async (req: Request, res: Response) => {
  try {
    logger.info(
      `req.body类型: ${typeof req.body}, keys: ${req.body ? Object.keys(req.body).join(",") : "null"}`,
    );
    const data = req.body as TrackData | BatchTrackData;

    if (!data || !data.appId) {
      logger.warn(`埋点失败 - 无效请求体: ${JSON.stringify(req.body)}`);
      error(res, "无效的请求数据", 1, 400);
      return;
    }

    logger.info(
      `收到埋点请求: appId=${data.appId}, bodyKeys=${Object.keys(data).join(",")}`,
    );

    if ("events" in data && Array.isArray(data.events)) {
      logger.info(`批量埋点: 事件数=${data.events.length}`);
      const project = await Project.findOne({ appId: data.appId });
      if (!project) {
        logger.warn(`埋点失败 - 无效的AppID: ${data.appId}`);
        error(res, "无效的 App ID", 1, 400);
        return;
      }

      const eventDocs = data.events.map((e) => ({
        projectId: project._id,
        appId: data.appId,
        eventType: e.type,
        eventName: e.event,
        pageUrl: (e.properties?.url as string) || "",
        properties: e.properties || {},
        userId: data.userId,
        sessionId: data.sessionId,
        deviceInfo: {},
        timestamp: data.timestamp ? new Date(data.timestamp) : new Date(),
      }));

      await Event.insertMany(eventDocs);
      logger.info(
        `批量埋点成功: appId=${data.appId}, 事件数=${eventDocs.length}`,
      );
      success(res, { success: true, count: eventDocs.length });
      return;
    }

    const singleData = data as TrackData;
    const project = await Project.findOne({ appId: singleData.appId });
    if (!project) {
      logger.warn(`埋点失败 - 无效的AppID: ${singleData.appId}`);
      error(res, "无效的 App ID", 1, 400);
      return;
    }

    const event = new Event({
      projectId: project._id,
      appId: singleData.appId,
      eventType: singleData.eventType,
      eventName: singleData.eventName || singleData.eventType,
      pageUrl: singleData.pageUrl || "",
      properties: singleData.properties || {},
      userId: singleData.userId,
      sessionId: singleData.sessionId,
      deviceInfo: singleData.deviceInfo || {},
      timestamp: singleData.timestamp
        ? new Date(singleData.timestamp)
        : new Date(),
    });

    await event.save();
    success(res, { success: true });
  } catch (err) {
    logger.error("埋点异常", err);
    error(res, "服务器错误", 1, 500);
  }
});

router.get("/", async (req: Request, res: Response) => {
  try {
    const { appId, e, n, p, u, s, d, t } = req.query;

    logger.debug(
      `收到埋点数据(GET): appId=${appId}, eventType=${e}, eventName=${n}`,
    );

    const project = await Project.findOne({ appId: appId as string });
    if (!project) {
      logger.warn(`埋点失败(GET) - 无效的AppID: ${appId}`);
      error(res, "无效的 App ID", 1, 400);
      return;
    }

    const event = new Event({
      projectId: project._id,
      appId: appId as string,
      eventType: (e as string) || "custom",
      eventName: (n as string) || (e as string),
      pageUrl: (p as string) || "",
      properties: {},
      userId: u as string,
      sessionId: s as string,
      deviceInfo: typeof d === "string" ? JSON.parse(d) : {},
      timestamp: t ? new Date(t as string) : new Date(),
    });

    await event.save();
    success(res, { success: true });
  } catch (err) {
    logger.error("埋点异常(GET)", err);
    error(res, "服务器错误", 1, 500);
  }
});

export default router;
