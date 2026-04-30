# Pylon 前端埋点系统

一个功能完整的前端埋点系统，支持手动埋点和自动埋点，提供完善的数据采集、存储和可视化分析能力。

## 功能特性

### 埋点 SDK

- **手动埋点**: 灵活的 `track()` 方法支持自定义事件上报
- **自动埋点**: 页面浏览、性能监控、JS 错误、资源加载失败、API 错误、白屏检测
- **跨域上报**: Beacon API + 图片信标双层降级方案
- **批量上报**: localStorage 缓存，定时批量发送，减少请求次数
- **离线支持**: 断网时数据暂存，恢复网络后自动补传

### 后端服务

- **用户认证**: JWT 认证，Token 有效期 8 小时
- **权限管理**: 三级权限体系（超级管理员、项目管理员、普通成员）
- **多项目支持**: 项目数据隔离，独立配置管理
- **数据存储**: MongoDB 持久化存储
- **API 接口**: 完整的 RESTful API，支持事件查询、趋势分析、数据导出

### 前端管理界面

- **数据看板**: 实时数据统计展示
- **事件列表**: 支持筛选、搜索、分页
- **项目管理**: 创建、编辑、成员管理
- **用户管理**: 用户列表、角色管理（超级管理员）

## 技术栈

| 模块     | 技术       | 版本  |
| -------- | ---------- | ----- |
| 埋点 SDK | TypeScript | ^5.0  |
| 构建工具 | Rollup     | ^4.0  |
| 后端服务 | Node.js    | ^20.0 |
| 后端框架 | Express    | ^4.0  |
| 数据库   | MongoDB    | ^7.0  |
| 前端框架 | React      | ^18.0 |
| 前端构建 | Vite       | ^5.0  |
| UI 组件  | Ant Design | ^5.0  |

## 项目结构

```
pylon/
├── pylon-sdk/          # 埋点 SDK
│   ├── src/            # 源码
│   │   ├── index.ts    # SDK 入口
│   │   └── tracker.ts  # 核心追踪器
│   ├── dist/           # 构建产物
│   └── package.json
├── server/             # 后端服务
│   ├── api/            # API 路由
│   ├── models/         # 数据模型
│   ├── middleware/     # 中间件
│   ├── scripts/        # 初始化脚本
│   └── server.js       # 服务入口
├── client/             # 前端管理界面
│   ├── src/            # 源码
│   ├── dist/           # 构建产物
│   └── package.json
└── package.json        # 根目录配置
```

## 快速开始

### 环境要求

- Node.js >= 20.0
- MongoDB >= 7.0

### 安装依赖

```bash
# 安装所有依赖
npm run install:all
```

### 初始化数据

```bash
cd server
node scripts/init.ts
```

初始化后会创建默认超级管理员账号：

- 邮箱: `admin`
- 密码: `123456`

### 启动服务

```bash
# 开发模式（同时启动前后端）
npm run dev

# 或分别启动
npm run dev:server  # 后端服务，端口 3000
npm run dev:client  # 前端开发服务器，端口 5173
```

### 构建生产版本

```bash
npm run build
```

## SDK 使用

### 安装方式

**方式 1：npm 包**

```bash
npm install @pylon/tracker
```

```javascript
import Pylon from "@pylon/tracker";

Pylon.init({
  appId: "your-project-app-id",
  serverUrl: "http://localhost:3000",
});
```

**方式 2：CDN 引入**

```html
<script src="/sdk/pylon.js"></script>
<script>
  Pylon.init({
    appId: "your-project-app-id",
    serverUrl: "http://localhost:3000",
  });
</script>
```

### API 接口

```javascript
// 初始化
Pylon.init(options);

// 手动埋点
Pylon.track(eventName, properties);

// 设置用户信息
Pylon.setUser(userId, userInfo);

// 设置自定义属性
Pylon.setProperty(key, value);

// 立即上报
Pylon.flush();
```

### 配置选项

| 选项          | 类型    | 默认值 | 说明                 |
| ------------- | ------- | ------ | -------------------- |
| appId         | string  | -      | 项目 App ID（必填）  |
| serverUrl     | string  | -      | 服务端地址（必填）   |
| debug         | boolean | false  | 是否开启调试模式     |
| batchSize     | number  | 20     | 批量上报数量阈值     |
| flushInterval | number  | 5000   | 自动上报间隔（毫秒） |
| autoTrack     | boolean | true   | 是否开启自动埋点     |

## API 文档

### 认证接口

| 接口                | 方法 | 说明       |
| ------------------- | ---- | ---------- |
| `/api/auth/login`   | POST | 用户登录   |
| `/api/auth/logout`  | POST | 用户登出   |
| `/api/auth/refresh` | POST | 刷新 Token |

### 事件接口

| 接口                 | 方法     | 说明         |
| -------------------- | -------- | ------------ |
| `/api/events`        | GET      | 获取事件列表 |
| `/api/events/trend`  | GET      | 获取事件趋势 |
| `/api/events/export` | GET      | 导出事件数据 |
| `/api/track`         | POST/GET | 埋点上报     |

### 项目接口

| 接口                        | 方法   | 说明         |
| --------------------------- | ------ | ------------ |
| `/api/projects`             | GET    | 获取项目列表 |
| `/api/projects`             | POST   | 创建项目     |
| `/api/projects/:id`         | GET    | 获取项目详情 |
| `/api/projects/:id`         | PUT    | 更新项目     |
| `/api/projects/:id`         | DELETE | 删除项目     |
| `/api/projects/:id/members` | GET    | 获取项目成员 |
| `/api/projects/:id/members` | POST   | 添加项目成员 |

### 用户接口

| 接口             | 方法   | 说明         |
| ---------------- | ------ | ------------ |
| `/api/users`     | GET    | 获取用户列表 |
| `/api/users`     | POST   | 创建用户     |
| `/api/users/:id` | GET    | 获取用户详情 |
| `/api/users/:id` | PUT    | 更新用户     |
| `/api/users/:id` | DELETE | 删除用户     |

## 权限说明

| 角色       | 权限                   |
| ---------- | ---------------------- |
| 超级管理员 | 管理所有项目和用户     |
| 项目管理员 | 管理所属项目、添加成员 |
| 普通成员   | 查看所属项目数据       |

## 开发指南

### 代码规范

- ESLint: 代码质量检查
- Prettier: 代码格式化

### 提交规范

```
feat: 添加新功能
fix: 修复 bug
docs: 更新文档
style: 代码格式调整
refactor: 代码重构
test: 测试用例
```

## 许可证

MIT License

## 贡献

欢迎提交 Issue 和 Pull Request！
