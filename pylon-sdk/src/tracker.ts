/**
 * Pylon 埋点追踪器
 * 用于采集用户行为数据并上报到服务端
 */

export interface Options {
  appId: string;
  serverUrl: string;
  autoTrack?: boolean;
  sampleRate?: number;
}

export interface EventData {
  event: string;
  type: string;
  properties?: Record<string, unknown>;
  metrics?: Record<string, number>;
  error?: Record<string, unknown>;
}

/**
 * 埋点追踪器类
 * 负责采集事件数据、批量上报、支持自动埋点和手动埋点
 */
class Tracker {
  private options: Options;
  private queue: EventData[] = [];
  private anonymousId: string;
  private userId?: string;
  private sessionId: string;
  private lastUrl: string = "";
  private readonly STORAGE_KEY = "pylon_queue";
  private readonly MAX_QUEUE_SIZE = 1000;
  private readonly EXPIRY_DAYS = 7;
  private boundHandlers: {
    popstate?: () => void;
    hashchange?: () => void;
    error?: (e: ErrorEvent) => void;
    load?: () => void;
  } = {};
  private clickHandler?: (e: Event) => void;
  private resourceObserver?: PerformanceObserver;

  constructor(options: Options) {
    if ((window as any).PylonTracker) {
      (window as any).PylonTracker.destroy?.();
    }

    this.options = {
      sampleRate: 100,
      autoTrack: true,
      ...options,
    };
    this.anonymousId = this.generateId();
    this.sessionId = this.generateId();
    if (this.options.autoTrack) {
      this.setupAutoTrack();
    }
    this.retryPendingEvents();
    (window as any).PylonTracker = this;
  }

  /**
   * 生成唯一标识符
   */
  private generateId(): string {
    return (
      Math.random().toString(36).substring(2, 15) + Date.now().toString(36)
    );
  }

  private getStoredQueue(): Array<{ data: unknown; timestamp: number }> {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  }

  private saveToStorage(
    items: Array<{ data: unknown; timestamp: number }>,
  ): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(items));
    } catch {
      console.warn("Pylon: Failed to save to localStorage");
    }
  }

  private addToStorage(data: unknown): void {
    const queue = this.getStoredQueue();
    queue.push({ data, timestamp: Date.now() });
    if (queue.length > this.MAX_QUEUE_SIZE) {
      queue.shift();
    }
    this.saveToStorage(queue);
  }

  private clearStorage(): void {
    localStorage.removeItem(this.STORAGE_KEY);
  }

  private async retryPendingEvents(): Promise<void> {
    const stored = this.getStoredQueue();
    if (stored.length === 0) return;

    const now = Date.now();
    const expiryMs = this.EXPIRY_DAYS * 24 * 60 * 60 * 1000;
    const validItems = stored.filter((item) => now - item.timestamp < expiryMs);

    if (validItems.length === 0) {
      this.clearStorage();
      return;
    }

    for (const item of validItems) {
      try {
        await this.sendData(item.data);
        const queue = this.getStoredQueue().filter(
          (q) => q.timestamp !== item.timestamp,
        );
        this.saveToStorage(queue);
      } catch {
        break;
      }
    }
  }

  private async sendData(data: unknown): Promise<void> {
    return new Promise((resolve, reject) => {
      fetch(this.options.serverUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        keepalive: true,
      })
        .then((response) => {
          if (response.ok) {
            resolve();
          } else {
            reject(new Error(`HTTP ${response.status}`));
          }
        })
        .catch(reject);
    });
  }

  /**
   * 设置自动埋点
   * 包括：页面浏览、按钮点击、JS错误、性能监控、资源加载错误
   */
  private setupAutoTrack(): void {
    this.trackPageView();
    this.setupSPAPageView();
    this.setupClickTracking();
    this.setupErrorTracking();
    this.setupPerformanceTracking();
    this.setupResourceTracking();
  }

  /**
   * 手动埋点方法
   * @param event 事件名称
   * @param properties 自定义属性
   */
  track(event: string, properties?: Record<string, unknown>): void {
    const eventData: EventData = {
      event,
      type: "track",
      properties,
    };
    this.queue.push(eventData);
    this.flush();
  }

  /**
   * 页面浏览埋点（初始加载）
   * 采集页面URL、来源、标题等信息
   */
  trackPageView(): void {
    const eventData: EventData = {
      event: "pageview",
      type: "pageview",
      properties: {
        url: window.location.href,
        referrer: document.referrer,
        title: document.title,
      },
    };
    this.lastUrl = window.location.href;
    this.queue.push(eventData);
    this.flush();
  }

  /**
   * 单页面应用页面浏览埋点
   * 监听 history.pushState、history.replaceState、hashchange 事件
   * 适用于 Vue、React、Angular 等 SPA 框架
   */
  private setupSPAPageView(): void {
    const originalPushState = history.pushState.bind(history);
    const originalReplaceState = history.replaceState.bind(history);

    history.pushState = (
      ...args: [data: unknown, title: string, url?: string | URL | null]
    ) => {
      originalPushState(...args);
      this.handleUrlChange();
    };

    history.replaceState = (
      ...args: [data: unknown, title: string, url?: string | URL | null]
    ) => {
      originalReplaceState(...args);
      this.handleUrlChange();
    };

    this.boundHandlers.popstate = () => {
      this.handleUrlChange();
    };
    this.boundHandlers.hashchange = () => {
      this.handleUrlChange();
    };

    window.addEventListener("popstate", this.boundHandlers.popstate);
    window.addEventListener("hashchange", this.boundHandlers.hashchange);
  }

  /**
   * 处理 URL 变化
   * 检查是否为新页面，如果是则触发 PV 埋点
   */
  private handleUrlChange(): void {
    const currentUrl = window.location.href;
    if (currentUrl !== this.lastUrl) {
      this.lastUrl = currentUrl;
      const eventData: EventData = {
        event: "pageview",
        type: "pageview",
        properties: {
          url: currentUrl,
          referrer: window.history.state || "",
          title: document.title,
          isSPA: true,
        },
      };
      this.queue.push(eventData);
      this.flush();
    }
  }

  /**
   * 按钮点击自动埋点
   * 监听按钮、链接、输入框等交互元素的点击事件
   */
  private getElementText(element: HTMLElement): string {
    const ariaLabel = element.getAttribute("aria-label");
    if (ariaLabel) {
      return ariaLabel;
    }

    const text = element.innerText || element.textContent;
    if (text?.trim()) {
      return text.trim();
    }

    const child = element.firstElementChild as HTMLElement | null;
    console.log(child);

    if (child) {
      const childText = child.innerText || child.textContent;
      if (childText?.trim()) {
        return childText.trim();
      }
    }

    const childNodes = Array.from(element.childNodes);
    for (const node of childNodes) {
      if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) {
        return node.textContent.trim();
      }
    }

    return "";
  }

  private setupClickTracking(): void {
    this.clickHandler = (event: Event) => {
      const target = event.target as HTMLElement;
      const tagName = target.tagName.toLowerCase();
      const eventData: EventData = {
        event: "click",
        type: "click",
        properties: {
          url: window.location.href,
          tag: tagName,
          text: this.getElementText(target),
          id: target.id || "",
          className: target.className || "",
          href: target.getAttribute("href") || "",
          name: (target as HTMLInputElement).name || "",
          type: (target as HTMLInputElement).type || "",
        },
      };
      this.queue.push(eventData);
    };
    document.addEventListener("click", this.clickHandler);
  }

  /**
   * JS错误监听
   * 捕获未处理的JavaScript错误
   */
  private setupErrorTracking(): void {
    this.boundHandlers.error = (event: ErrorEvent) => {
      const eventData: EventData = {
        event: "js_error",
        type: "js_error",
        properties: {
          url: window.location.href,
        },
        error: {
          message: event.message,
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
          stack: event.error?.stack,
        },
      };
      this.queue.push(eventData);
    };
    window.addEventListener("error", this.boundHandlers.error);
  }

  /**
   * 性能监控
   * 采集页面加载性能指标
   */
  private setupPerformanceTracking(): void {
    this.boundHandlers.load = () => {
      const perf = performance.getEntriesByType(
        "navigation",
      )[0] as PerformanceNavigationTiming;
      const eventData: EventData = {
        event: "performance",
        type: "performance",
        properties: {
          url: window.location.href,
        },
        metrics: {
          domContentLoaded: perf.domContentLoadedEventEnd - perf.fetchStart,
          load: perf.loadEventEnd - perf.fetchStart,
          firstContentfulPaint: this.getFCP(),
          timeToFirstByte: perf.responseStart - perf.requestStart,
        },
      };
      this.queue.push(eventData);
    };
    window.addEventListener("load", this.boundHandlers.load);
  }

  /**
   * 获取首次内容绘制时间
   */
  private getFCP(): number {
    const entries = performance.getEntriesByType("paint");
    const fcpEntry = entries.find(
      (e: PerformanceEntry) => e.name === "first-contentful-paint",
    );
    return fcpEntry ? fcpEntry.startTime : 0;
  }

  /**
   * 资源加载错误监控
   * 监听静态资源（图片、脚本、样式等）加载失败
   */
  private setupResourceTracking(): void {
    const observer = new PerformanceObserver((list) => {
      list.getEntries().forEach((entry) => {
        const resourceEntry = entry as PerformanceResourceTiming;
        if (resourceEntry.responseStatus >= 400) {
          const eventData: EventData = {
            event: "resource_error",
            type: "resource_error",
            properties: {
              url: window.location.href,
              name: entry.name,
              type:
                (
                  entry as PerformanceResourceTiming & {
                    initiatorType?: string;
                  }
                ).initiatorType || "unknown",
              status: resourceEntry.responseStatus,
            },
          };
          this.queue.push(eventData);
        }
      });
    });
    observer.observe({ entryTypes: ["resource"] });
    this.resourceObserver = observer;
  }

  /**
   * 检查是否达到批量上报阈值
   * 阈值设为10条事件
   */
  private flush(): void {
    if (this.queue.length >= 10) {
      this.sendBatch();
    }
  }

  /**
   * 批量发送事件数据
   * 支持Beacon API和图片信标两种方式
   */
  private sendBatch(): void {
    const batch = [...this.queue];
    this.queue = [];

    const data = {
      appId: this.options.appId,
      anonymousId: this.anonymousId,
      userId: this.userId,
      sessionId: this.sessionId,
      events: batch,
      timestamp: Date.now(),
    };

    this.sendData(data).catch(() => {
      this.addToStorage(data);
    });
  }

  /**
   * 销毁追踪器
   * 移除所有事件监听器，清理资源
   */
  destroy(): void {
    if (this.boundHandlers.popstate) {
      window.removeEventListener("popstate", this.boundHandlers.popstate);
    }
    if (this.boundHandlers.hashchange) {
      window.removeEventListener("hashchange", this.boundHandlers.hashchange);
    }
    if (this.boundHandlers.error) {
      window.removeEventListener("error", this.boundHandlers.error);
    }
    if (this.boundHandlers.load) {
      window.removeEventListener("load", this.boundHandlers.load);
    }
    if (this.clickHandler) {
      document.removeEventListener("click", this.clickHandler);
    }
    if (this.resourceObserver) {
      this.resourceObserver.disconnect();
    }

    this.queue = [];
    delete (window as any).PylonTracker;
  }

  /**
   * 设置用户ID
   * 用于关联登录用户
   */
  setUser(userId: string): void {
    this.userId = userId;
  }
}

export default Tracker;
