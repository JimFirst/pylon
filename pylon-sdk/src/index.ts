/**
 * Pylon 埋点 SDK 入口文件
 * 提供 init、track、setUser 等方法
 */

import Tracker, { Options } from "./tracker";

let instance: Tracker | null = null;

/**
 * 初始化埋点 SDK
 * @param options 配置选项
 * @returns Tracker 实例
 */
export function init(options: Options): Tracker {
  if (!instance) {
    instance = new Tracker(options);
  }
  return instance;
}

/**
 * 手动埋点方法
 * @param event 事件名称
 * @param properties 自定义属性
 */
export function track(
  event: string,
  properties?: Record<string, unknown>,
): void {
  if (instance) {
    instance.track(event, properties);
  }
}

/**
 * 设置用户ID
 * @param userId 用户ID
 */
export function setUser(userId: string): void {
  if (instance) {
    instance.setUser(userId);
  }
}

export { Tracker };
