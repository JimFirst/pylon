import mongoose, { Schema, Document, Model } from "mongoose";

export type EventType =
  | "pageview"
  | "click"
  | "performance"
  | "js_error"
  | "resource_error"
  | "api_error"
  | "blank_screen"
  | "crash"
  | "custom";

export interface IEvent extends Document {
  projectId: mongoose.Types.ObjectId;
  appId: string;
  eventType: EventType;
  eventName: string;
  pageUrl: string;
  properties: Record<string, unknown>;
  userId?: string;
  sessionId?: string;
  deviceInfo: Record<string, unknown>;
  ip?: string;
  timestamp: Date;
  createdAt: Date;
}

const eventSchema = new Schema<IEvent>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: true },
    appId: { type: String, required: true, index: true },
    eventType: {
      type: String,
      enum: [
        "pageview",
        "click",
        "performance",
        "js_error",
        "resource_error",
        "api_error",
        "blank_screen",
        "crash",
        "custom",
      ],
      required: true,
      index: true,
    },
    eventName: { type: String, required: true, index: true },
    pageUrl: { type: String, default: "" },
    properties: { type: Schema.Types.Mixed, default: {} },
    userId: { type: String },
    sessionId: { type: String },
    deviceInfo: { type: Schema.Types.Mixed, default: {} },
    ip: { type: String },
    timestamp: { type: Date, default: Date.now, index: true },
    createdAt: { type: Date, default: Date.now },
  },
  {
    collection: "events",
  },
);

eventSchema.index({ projectId: 1, createdAt: -1 });
eventSchema.index({ appId: 1, eventType: 1, createdAt: -1 });

export const Event: Model<IEvent> = mongoose.model<IEvent>(
  "Event",
  eventSchema,
);
