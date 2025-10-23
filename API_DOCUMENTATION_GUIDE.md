# Tentix API 文档编写指南

> 本文档面向 AI 文档生成工具，提供 Tentix 项目的 API 接口架构总览与详细说明。

## 项目概述

**Tentix** = Ten (10x Efficiency) Tix (Ticketing System)

一个 AI 原生的客户服务平台，提供 10 倍加速的问题解决能力。

### 核心特性

- 🚀 10 倍更快的响应时间
- 🤖 10 倍更少的人工介入
- 😊 10 倍更高的客户满意度
- 基于 LangGraph 的 AI 工作流
- 统一向量知识库（PostgreSQL + pgvector）
- 多渠道通知支持（飞书等）
- 可扩展的模块化架构

## 技术架构

### 技术栈

- **Runtime**: Bun (JavaScript/TypeScript runtime)
- **Monorepo**: Turborepo
- **Backend**: Hono 框架
- **Frontend**: React 19 + Vite
- **Database**: PostgreSQL + Drizzle ORM + pgvector
- **Authentication**: JWT + AES-CBC 加密
- **Object Storage**: MinIO (S3-compatible)
- **Real-time**: WebSocket + SSE (Server-Sent Events)

### 项目结构

```
tentix/
├── server/              # 后端 API 服务
│   ├── api/            # API 路由模块
│   │   ├── auth/       # 认证模块
│   │   ├── user/       # 用户模块
│   │   ├── ticket/     # 工单模块
│   │   ├── chat/       # 聊天模块
│   │   ├── admin/      # 管理模块
│   │   ├── file/       # 文件模块
│   │   ├── feishu/     # 飞书集成
│   │   ├── feedback/   # 反馈模块
│   │   └── kb/         # 知识库模块
│   └── db/             # 数据库 Schema
├── frontend/           # React 前端应用
└── packages/           # 共享包
```

## API 架构设计

### 1. 认证与授权

#### 认证机制

- **Token 格式**: Bearer Token
- **加密方式**: AES-CBC
- **Token 结构**: `{userId}###{role}###{expireTime}`（加密后）
- **有效期**: 30 天
- **存储**: 数据库 `user_session` 表

#### 角色系统

```typescript
type UserRole = "customer" | "agent" | "technician" | "admin" | "system" | "ai";
```

- **customer**: 客户，可创建工单、发送消息
- **agent**: 客服，处理工单、回复消息
- **technician**: 技术人员，可作为技术支持加入工单
- **admin**: 管理员，全部权限
- **system**: 系统用户（内部使用）
- **ai**: AI 用户，自动回复

#### 中间件体系

```typescript
// 认证中间件（所有需要登录的接口）
authMiddleware;

// 权限中间件
staffOnlyMiddleware(); // 仅员工（agent/technician/admin）
customerOnlyMiddleware(); // 仅客户
adminOnlyMiddleware(); // 仅管理员
```

### 2. API 模块详解

---

## 模块 1: 认证模块 (`/api/auth`)

### 接口列表

#### 1.1 密码登录

```
POST /api/auth/login
```

**请求体**:

```json
{
  "name": "string (min: 1)",
  "password": "string (min: 6)"
}
```

**响应**:

```json
{
  "id": "number",
  "role": "string",
  "name": "string",
  "token": "string",
  "expireTime": "number",
  "needReset": "boolean?" // 首次登录需要重置密码
}
```

**特殊说明**:

- 在 Sealos 平台上禁用
- 使用 `password` provider 查找用户
- 如果 `needReset=true`，前端需引导用户重置密码

#### 1.2 用户注册

```
POST /api/auth/register
```

**请求体**:

```json
{
  "name": "string (min: 1)",
  "password": "string (min: 6)"
}
```

**响应**:

```json
{
  "id": "number",
  "role": "string",
  "token": "string",
  "expireTime": "number"
}
```

**特殊说明**:

- 在 Sealos 平台上禁用
- 可通过环境变量 `DISABLE_REGISTER` 禁用注册
- 新用户默认角色为 `customer`

#### 1.3 第三方登录/注册

```
POST /api/auth/third-party?token={jwt_token}
```

**查询参数**:

- `token`: 第三方 JWT token

**认证方式**:

1. **JWT 方式**: 使用 `THIRD_PARTY_TOKEN` 作为密钥解密
2. **API 方式**: 调用 `THIRD_PARTY_API` 验证 token

**JWT Payload 必需字段**:

```json
{
  "name": "string (required)",
  "nickname": "string?",
  "realName": "string?",
  "phoneNum": "string?",
  "avatar": "string?",
  "email": "string?",
  "level": "number?",
  "meta": "object?",
  "exp": "number (required)"
}
```

**响应**:

```json
{
  "id": "number",
  "role": "string",
  "token": "string",
  "expireTime": "number"
}
```

#### 1.4 Sealos 平台登录

```
POST /api/auth/sealos
```

**请求体**:

```json
{
  "token": "string (Sealos JWT)",
  "userInfo": {
    "name": "string",
    "avatar": "string"
  }
}
```

**特殊说明**:

- 仅在 `TARGET_PLATFORM=sealos` 时可用
- 使用 `SEALOS_APP_TOKEN` 验证 JWT
- 自动创建或更新用户

#### 1.5 重置密码

```
POST /api/auth/reset-password
```

**请求体**:

```json
{
  "id": "number",
  "currentPassword": "string (min: 6)",
  "newPassword": "string (min: 6)"
}
```

**响应**:

```json
{
  "id": "number",
  "name": "string",
  "role": "string",
  "token": "string",
  "expireTime": "number"
}
```

**特殊说明**:

- 重置后自动登录
- 清除 `needReset` 标志

---

## 模块 2: 用户模块 (`/api/user`)

**所有接口需要**: `authMiddleware`

#### 2.1 获取个人信息

```
GET /api/user/info
```

**响应**:

```json
{
  "id": "number",
  "name": "string",
  "nickname": "string",
  "realName": "string",
  "phoneNum": "string",
  "avatar": "string",
  "role": "string",
  "email": "string",
  "registerTime": "string",
  "level": "number",
  "meta": "object",
  "sealosId": "string?" // 如果绑定了 Sealos
}
```

#### 2.2 获取 Sealos ID

```
GET /api/user/sealosId
```

**响应**:

```json
{
  "sealosId": "string?"
}
```

#### 2.3 更新个人资料

```
POST /api/user/updateProfile
```

**请求体**:

```json
{
  "avatar": "string?",
  "nickname": "string?",
  "realName": "string?",
  "email": "string?"
}
```

**响应**:

```json
{
  "success": "boolean",
  "message": "string"
}
```

#### 2.4 获取账号绑定信息

```
GET /api/user/identities
```

**权限**: 仅非客户角色可访问

**响应**:

```json
{
  "identities": [
    {
      "id": "number",
      "provider": "string", // password | sealos | feishu | third_party
      "providerUserId": "string",
      "metadata": "object",
      "isPrimary": "boolean",
      "createdAt": "string"
    }
  ]
}
```

#### 2.5 解绑飞书账号

```
DELETE /api/user/unbind-feishu
```

**权限**: 仅非客户角色

**响应**:

```json
{
  "success": "boolean",
  "message": "string"
}
```

#### 2.6 获取用户工单列表

```
GET /api/user/tickets
```

**查询参数**:

- `page`: 页码（默认: 1）
- `pageSize`: 每页数量（默认: 20，最大: 100）
- `keyword`: 搜索关键词（搜索工单 ID 或标题）
- `pending`: 是否包含待处理（true/false）
- `in_progress`: 是否包含处理中（true/false）
- `resolved`: 是否包含已解决（true/false）
- `scheduled`: 是否包含已计划（true/false）

**响应**:

```json
{
  "tickets": [
    {
      "id": "string",
      "title": "string",
      "status": "pending | in_progress | resolved | scheduled",
      "priority": "low | medium | high | urgent",
      "category": "bug | feature | question | other",
      "createdAt": "string",
      "updatedAt": "string",
      "customer": {
        "id": "number",
        "name": "string",
        "nickname": "string",
        "avatar": "string"
      },
      "agent": {
        "id": "number",
        "name": "string",
        "nickname": "string",
        "avatar": "string"
      },
      "messages": [
        {
          "id": "number",
          "content": "string (abbreviated)",
          "createdAt": "string",
          "readStatus": []
        }
      ]
    }
  ],
  "totalCount": "number",
  "totalPages": "number",
  "currentPage": "number"
}
```

#### 2.7 获取应用配置

```
GET /api/user/config
```

**响应**:

```json
{
  "appName": "string",
  "logo": "string",
  "modules": ["string"]
  // ... 其他配置信息
}
```

---

## 模块 3: 工单模块 (`/api/ticket`)

**所有接口需要**: `authMiddleware`

#### 3.1 创建工单

```
POST /api/ticket/create
```

**权限**: 仅客户（`customerOnlyMiddleware`）

**请求体**:

```json
{
  "title": "string",
  "description": "TipTap JSON Content",
  "module": "string?",
  "area": "string?",
  "sealosNamespace": "string?",
  "occurrenceTime": "string (datetime)?",
  "priority": "low | medium | high | urgent",
  "status": "pending | in_progress | resolved | scheduled"
}
```

**特殊说明**:

- `description` 必须是有效的 TipTap JSON 格式
- 自动分配给当前工单最少的客服（agent）
- 创建时记录工单历史

**响应**:

```json
{
  "status": "success | error",
  "id": "string (ticket ID)",
  "createdAt": "string (ISO datetime)"
}
```

#### 3.2 获取所有工单（员工）

```
GET /api/ticket/all
```

**权限**: 仅员工（`staffOnlyMiddleware`）

**查询参数**:

- `page`: 页码（默认: 1）
- `pageSize`: 每页数量（默认: 20，最大: 100）
- `keyword`: 搜索工单 ID 或标题
- `pending`: 包含待处理（true/false）
- `in_progress`: 包含处理中（true/false）
- `resolved`: 包含已解决（true/false）
- `scheduled`: 包含已计划（true/false）
- `createdAt_start`: 创建时间起始（ISO datetime）
- `createdAt_end`: 创建时间结束（ISO datetime）
- `module`: 按模块筛选

**响应**:

```json
{
  "tickets": [
    {
      "id": "string",
      "title": "string",
      "status": "string",
      "priority": "string",
      "createdAt": "string",
      "updatedAt": "string",
      "agent": { "id": "number", "name": "string", ... },
      "customer": { "id": "number", "name": "string", ... },
      "messages": [{ "content": "string (abbreviated)", ... }]
    }
  ],
  "totalCount": "number",
  "totalPages": "number",
  "currentPage": "number",
  "stats": [
    { "status": "pending", "count": 10 },
    { "status": "in_progress", "count": 5 },
    ...
  ]
}
```

#### 3.3 获取工单详情

```
GET /api/ticket/info?id={ticket_id}
```

**权限控制**:

- **客户**: 只能查看自己的工单，不显示内部消息（`isInternal=false`）
- **员工**: 可查看所有工单，包含内部消息

**响应**:

```json
{
  "id": "string",
  "title": "string",
  "description": "TipTap JSON",
  "module": "string",
  "area": "string",
  "status": "string",
  "priority": "string",
  "category": "string",
  "createdAt": "string",
  "updatedAt": "string",
  "customer": {
    "id": "number",
    "name": "string",
    "nickname": "string",
    "avatar": "string",
    "sealosId": "string?"
  },
  "agent": {
    "id": "number",
    "name": "string",
    "nickname": "string",
    "avatar": "string",
    "sealosId": "string?"
  },
  "technicians": [
    { "id": "number", "name": "string", ... }
  ],
  "tags": [
    { "id": "number", "name": "string", "color": "string" }
  ],
  "messages": [
    {
      "id": "number",
      "senderId": "number",
      "content": "TipTap JSON",
      "createdAt": "string",
      "isInternal": "boolean",
      "readStatus": [
        { "userId": "number", "readAt": "string" }
      ],
      "feedbacks": [
        { "feedbackType": "like | dislike", ... }
      ]
    }
  ],
  "ticketHistory": [
    {
      "id": "number",
      "type": "create | transfer | upgrade | update | ...",
      "operatorId": "number",
      "operator": { "id": "number", "name": "string" },
      "meta": "any",
      "description": "string",
      "createdAt": "string"
    }
  ],
  "ai": {
    "id": "number",
    "name": "string",
    "nickname": "string",
    "avatar": "string",
    "role": "ai"
  }?
}
```

#### 3.4 获取工单成员

```
GET /api/ticket/members?id={ticket_id}
```

**响应**:

```json
{
  "customer": { ... },
  "agent": { ... },
  "technicians": [{ ... }]
}
```

#### 3.5 转移工单

```
POST /api/ticket/transfer
```

**权限**: 仅员工

**请求体**:

```json
{
  "ticketId": "string",
  "targetStaffId": ["number"],
  "description": "string (max: 200)"
}
```

**特殊说明**:

- 可同时转移给多个员工
- 自动发送飞书通知（如果配置）
- 记录工单历史

**响应**:

```json
{
  "success": "boolean",
  "message": "string"
}
```

#### 3.6 升级工单优先级

```
POST /api/ticket/upgrade
```

**权限**: 仅员工

**请求体**:

```json
{
  "ticketId": "string",
  "priority": "low | medium | high | urgent",
  "description": "string (max: 200)"
}
```

**响应**:

```json
{
  "success": "boolean",
  "message": "string"
}
```

#### 3.7 更新工单状态

```
POST /api/ticket/updateStatus
```

**权限**:

- **客户**: 只能更新为 `resolved`
- **员工**: 可更新为任意状态

**请求体** (form-data):

```
ticketId: string
status: pending | in_progress | resolved | scheduled
description: string (max: 200)
```

**响应**:

```json
{
  "success": "boolean",
  "message": "string"
}
```

#### 3.8 加入工单作为技术人员

```
POST /api/ticket/joinAsTechnician
```

**权限**: 仅员工

**请求体** (form-data):

```
ticketId: string
```

**特殊说明**:

- 如果已是该工单的 agent，直接返回成功
- 自动增加该技术人员的工单计数

**响应**:

```json
{
  "success": "boolean",
  "message": "string"
}
```

#### 3.9 更新工单分类

```
POST /api/ticket/category
```

**权限**: 仅员工

**请求体** (form-data):

```
ticketId: string
category: bug | feature | question | other
```

**响应**:

```json
{
  "success": "boolean",
  "message": "string"
}
```

---

## 模块 4: 聊天模块 (`/api/chat`)

### 4.1 获取 WebSocket Token

```
GET /api/chat/token
```

**权限**: 需要认证

**响应**:

```json
{
  "token": "string (UUID)",
  "expiresIn": "number (seconds)"
}
```

**特殊说明**:

- Token 有效期: 默认 10 分钟
- 用于建立 WebSocket 连接

### 4.2 WebSocket 连接

```
GET /api/chat/ws?token={ws_token}&ticketId={ticket_id}
```

**协议**: WebSocket

**连接验证**:

1. 验证 token 有效性
2. 验证用户是否有权访问该工单
3. 客户只能访问自己的工单

**客户端消息类型**:

#### 4.2.1 心跳

```json
{
  "type": "heartbeat"
}
```

**服务器响应**:

```json
{
  "type": "heartbeat_ack",
  "timestamp": "number"
}
```

#### 4.2.2 发送消息

```json
{
  "type": "message",
  "content": "TipTap JSON Content",
  "tempId": "number?",
  "isInternal": "boolean?"
}
```

**特殊说明**:

- `isInternal=true`: 内部消息，客户不可见
- `tempId`: 客户端临时 ID，用于消息去重和乐观更新

**服务器响应**:

```json
{
  "type": "message_sent",
  "tempId": "number",
  "messageId": "number",
  "roomId": "string",
  "timestamp": "number"
}
```

**广播给其他用户**:

```json
{
  "type": "new_message",
  "messageId": "number",
  "roomId": "string",
  "userId": "number",
  "content": "TipTap JSON",
  "timestamp": "number",
  "isInternal": "boolean"
}
```

#### 4.2.3 输入状态

```json
{
  "type": "typing"
}
```

**广播**:

```json
{
  "type": "user_typing",
  "userId": "number",
  "roomId": "string",
  "timestamp": "number"
}
```

#### 4.2.4 消息已读

```json
{
  "type": "message_read",
  "messageId": "number"
}
```

**广播**:

```json
{
  "type": "message_read_update",
  "messageId": "number",
  "userId": "number",
  "readAt": "string"
}
```

#### 4.2.5 撤回消息

```json
{
  "type": "withdraw_message",
  "messageId": "number"
}
```

**广播**:

```json
{
  "type": "message_withdrawn",
  "messageId": "number",
  "roomId": "string",
  "userId": "number",
  "timestamp": "number",
  "isInternal": "boolean"
}
```

#### 4.2.6 Agent 首次回复

```json
{
  "type": "agent_first_message"
}
```

**特殊说明**:

- 仅 agent 角色可用
- 自动将工单状态更新为 `in_progress`
- 记录首次回复历史

### 4.3 AI 自动回复机制

**触发条件**:

1. 客户发送消息
2. 房间内没有非客户的真人（agent/technician/admin）
3. AI 回复次数未达到限制（`MAX_AI_RESPONSES_PER_TICKET`）
4. 工单状态不是 `resolved`
5. 工单未转人工

**AI 回复流程**:

1. 客户进入工单 → AI 发送欢迎消息（首次）
2. 客户发送消息 → AI 分析并回复
3. 使用 LangGraph 工作流：分析 → 生成查询 → 检索知识 → 生成答案
4. 在回复过程中广播 `user_typing` 状态

**AI 回复限制**:

- 通过环境变量 `MAX_AI_RESPONSES_PER_TICKET` 配置
- 防止 AI 无限循环回复

### 4.4 获取在线客户端

```
GET /api/chat/onlineClients
```

**权限**: 需要认证

**响应**:

```json
{
  "onlineClients": [
    {
      "roomId": "string",
      "clients": ["UUID"]
    }
  ]
}
```

### 4.5 订阅未读消息（SSE）

```
GET /api/chat/unread
```

**协议**: Server-Sent Events (SSE)

**特殊说明**:

- 用于实时推送未读消息
- 心跳间隔: 10 秒

**事件格式**:

```
event: new_message
data: {
  "roomId": "string",
  "userId": "number",
  "messageId": "number",
  "content": "TipTap JSON",
  "timestamp": "number",
  "isInternal": "boolean"
}
```

### 4.6 观察房间

```
POST /api/chat/observe
```

**权限**: 需要认证

**请求体**:

```json
{
  "roomId": ["string"]
}
```

**特殊说明**:

- 用于订阅多个工单的消息推送
- 配合 SSE 使用

---

## 模块 5: 管理员模块 (`/api/admin`)

### 5.1 获取员工列表

```
GET /api/admin/staffList
```

**权限**: 仅员工

**响应**:

```json
[
  {
    "id": "number",
    "name": "string",
    "nickname": "string",
    "avatar": "string",
    "role": "agent | technician",
    "ticketNum": "number",
    "workload": "Low | Medium | High"
  }
]
```

**工作负载计算**:

- Low: < 5 个工单
- Medium: 5-9 个工单
- High: ≥ 10 个工单

### 5.2 获取用户列表

```
GET /api/admin/users
```

**权限**: 仅管理员

**查询参数**:

- `page`: 页码（默认: 1）
- `limit`: 每页数量（默认: 20，最大: 100）
- `role`: 角色筛选（customer | agent | technician | admin | ai）
- `search`: 搜索用户名、真实姓名或用户 ID

**响应**:

```json
{
  "users": [
    {
      "id": "number",
      "name": "string",
      "nickname": "string",
      "realName": "string",
      "phoneNum": "string",
      "role": "string",
      "avatar": "string",
      "registerTime": "string",
      "level": "number",
      "email": "string"
    }
  ],
  "pagination": {
    "page": "number",
    "limit": "number",
    "total": "number",
    "totalPages": "number"
  }
}
```

### 5.3 更新用户角色

```
PATCH /api/admin/users/:id/role
```

**权限**: 仅管理员

**请求体**:

```json
{
  "role": "customer | agent | technician | admin | ai"
}
```

**特殊说明**:

- 不能分配 `system` 角色
- 更新后自动刷新员工缓存（如果角色变为员工）
- 设置 `forceRelogin=true`，强制用户重新登录

**响应**:

```json
{
  "success": "boolean",
  "user": {
    "id": "number",
    "name": "string",
    "role": "string"
  }
}
```

### 5.4 创建用户

```
POST /api/admin/create-user
```

**权限**: 仅管理员

**请求体**:

```json
{
  "name": "string (min: 3, max: 50)",
  "password": "string (min: 6, max: 100)",
  "realName": "string? (max: 50)",
  "phoneNum": "string? (格式: 1[3-9]\\d{9})",
  "nickname": "string? (max: 30)",
  "role": "customer | agent | technician | admin",
  "level": "number? (0-100, 默认: 1)",
  "email": "string? (有效邮箱)",
  "meta": "object? (默认: {})"
}
```

**特殊说明**:

- 在 Sealos 平台上禁用
- 创建的用户 `needReset=true`，首次登录需重置密码
- 用户名只能包含字母、数字、下划线和中文

**响应**:

```json
{
  "id": "number",
  "name": "string",
  "role": "string"
}
```

### 5.5 AI 工作流管理

参见子路由 `/api/admin/workflow`（暂未在本文档详述）

### 5.6 测试工单

参见子路由 `/api/admin/test-ticket`（暂未在本文档详述）

### 5.7 管理员聊天工具

参见子路由 `/api/admin/chat`（暂未在本文档详述）

---

## 模块 6: 反馈模块 (`/api/feedback`)

**所有接口需要**: `authMiddleware` + `customerOnlyMiddleware`

**限流**: 5 分钟内最多 300 次请求

### 6.1 消息反馈

```
POST /api/feedback/message
```

**请求体**:

```json
{
  "messageId": "number",
  "ticketId": "string",
  "feedbackType": "like | dislike",
  "dislikeReasons": ["string"]?, // feedbackType=dislike 时可用
  "feedbackComment": "string?",   // feedbackType=dislike 时可用
  "hasComplaint": "boolean?"      // feedbackType=dislike 时可用
}
```

**特殊说明**:

- 只能对自己工单的消息进行反馈
- 重复提交会更新已有反馈
- 使用 `onConflictDoUpdate` 处理幂等性

**响应**:

```json
{
  "success": "boolean",
  "message": "string",
  "data": {
    "id": "number",
    "feedbackType": "like | dislike"
  }
}
```

### 6.2 员工反馈

```
POST /api/feedback/staff
```

**请求体**:

```json
{
  "evaluatedId": "number",
  "ticketId": "string",
  "feedbackType": "like | dislike",
  "dislikeReasons": ["string"]?,
  "feedbackComment": "string?",
  "hasComplaint": "boolean?"
}
```

**验证规则**:

- 被评价用户必须是 `agent | technician | ai`
- 被评价用户必须参与了该工单
- 只能对自己工单的员工进行反馈

**响应**:

```json
{
  "success": "boolean",
  "message": "string",
  "data": {
    "id": "number",
    "feedbackType": "like | dislike"
  }
}
```

### 6.3 工单反馈

```
POST /api/feedback/ticket
```

**请求体**:

```json
{
  "ticketId": "string",
  "satisfactionRating": "number (1-5)",
  "dislikeReasons": ["string"]?, // satisfactionRating < 3 时可用
  "feedbackComment": "string?",  // satisfactionRating < 3 时可用
  "hasComplaint": "boolean?"     // satisfactionRating < 3 时可用
}
```

**验证规则**:

- 只能对 `status=resolved` 的工单进行反馈
- 只能对自己的工单进行反馈

**响应**:

```json
{
  "success": "boolean",
  "message": "string",
  "data": {
    "id": "number",
    "satisfactionRating": "number"
  }
}
```

### 6.4 获取工单技术人员及反馈

```
GET /api/feedback/technicians/:ticketId
```

**响应**:

```json
{
  "success": "boolean",
  "message": "string",
  "data": [
    {
      "id": "number",
      "name": "string",
      "nickname": "string",
      "avatar": "string",
      "feedbacks": [
        {
          "id": "number",
          "feedbackType": "like | dislike",
          "dislikeReasons": ["string"],
          "feedbackComment": "string",
          "hasComplaint": "boolean",
          "createdAt": "string"
        }
      ]
    }
  ]
}
```

**特殊说明**:

- 包含 agent 和所有 technicians
- 返回当前用户对他们的反馈记录

---

## 模块 7: 文件模块 (`/api/file`)

**所有接口需要**: `authMiddleware`

### 7.1 获取预签名上传 URL

```
GET /api/file/presigned-url?fileName={name}&fileType={type}
```

**查询参数**:

- `fileName`: 文件名
- `fileType`: 文件类型（MIME type）

**限流**: 客户角色 15 分钟内最多 50 次

**响应**:

```json
{
  "srcUrl": "string (完整访问 URL)",
  "fileName": "string (服务器生成的文件名)",
  "url": "string (预签名上传 URL)"
}
```

**使用流程**:

1. 调用此接口获取 `url`
2. 使用 PUT 方法上传文件到 `url`
3. 使用 `srcUrl` 访问已上传的文件

### 7.2 删除文件

```
DELETE /api/file/remove?fileName={name}
```

**查询参数**:

- `fileName`: 要删除的文件名

**响应**:

```json
{
  "message": "File removed"
}
```

**特殊说明**:

- 删除接口无限流
- 从 MinIO（或 S3）删除文件

---

## 模块 8: 飞书集成 (`/api/feishu`)

### 8.1 获取应用 ID

```
GET /api/feishu/appId
```

**权限**: 仅管理员

**响应**:

```json
{
  "appId": "string"
}
```

### 8.2 获取登录 URL

```
GET /api/feishu/login?redirect={url}
```

**查询参数**:

- `redirect`: 登录成功后的重定向 URL（可选）

**特殊说明**:

- 生成飞书 OAuth 授权链接
- 使用 CSRF token 防护
- 在飞书未配置时返回 500 错误

**响应**: 302 重定向到飞书授权页面

### 8.3 OAuth 回调

```
GET /api/feishu/callback?code={code}&state={state}
```

**查询参数**:

- `code`: 授权码
- `state`: CSRF token

**流程**:

1. 验证 CSRF token
2. 使用 `code` 换取 access_token
3. 获取用户信息（union_id）
4. 查找或创建用户（通过 `userIdentities` 表）
5. 生成 Tentix token
6. 重定向到目标页面，携带 token

**响应**: 302 重定向

### 8.4 获取部门用户列表（测试）

```
GET /api/feishu/userListByDepartment?departmentId={id}&userAccessToken={token}
```

**权限**: 仅管理员

**查询参数**:

- `departmentId`: 飞书部门 ID
- `userAccessToken`: 用户访问 token（格式: `u-xxx`）

**特殊说明**:

- 仅测试用途
- 生产环境隐藏

### 8.5 获取绑定 URL

```
GET /api/feishu/bind-url
```

**权限**: 仅员工

**特殊说明**:

- 用于员工绑定个人飞书账号
- 与登录流程类似，但目的是绑定而非登录

**响应**:

```json
{
  "bindUrl": "string"
}
```

### 8.6 绑定回调

```
GET /api/feishu/bind-callback?code={code}&state={state}
```

**流程**:

1. 验证 CSRF token 和缓存数据
2. 获取飞书用户信息
3. 检查 union_id 是否已绑定其他用户
4. 创建或更新 `userIdentities` 记录
5. 刷新员工缓存
6. 生成 token 并重定向

**特殊处理**:

- 如果 union_id 已绑定其他用户，重定向到错误页面
- 绑定成功后自动登录

**响应**: 302 重定向

---

## 模块 9: 知识库模块 (`/api/kb`)

**所有接口需要**: `authMiddleware` + `staffOnlyMiddleware`

### 9.1 收藏对话到知识库

```
POST /api/kb/favorited
```

**请求体**:

```json
{
  "ticketId": "string",
  "messageIds": ["number"]?,
  "favoritedBy": "number"
}
```

**特殊说明**:

- 如果已存在收藏记录，会先清理旧的知识库条目
- 创建或更新后，状态设为 `pending`
- 后台任务会异步处理知识库构建

**响应**:

```json
{
  "success": "boolean",
  "message": "string",
  "data": {
    "id": "number",
    "syncStatus": "pending"
  }
}
```

**知识库同步状态**:

- `pending`: 等待处理
- `processing`: 处理中
- `completed`: 已完成
- `failed`: 失败

---

## 数据库 Schema 概览

### 核心表结构

#### 1. users（用户表）

```sql
- id: serial primary key
- name: varchar(255) unique not null
- nickname: varchar(255)
- realName: varchar(255)
- avatar: text
- role: enum(customer, agent, technician, admin, system, ai)
- email: varchar(255)
- phoneNum: varchar(20)
- level: integer default 1
- meta: jsonb
- registerTime: timestamp
- forceRelogin: boolean default false
```

#### 2. user_identities（身份认证表）

```sql
- id: serial primary key
- userId: integer references users(id)
- provider: varchar(50) (password | sealos | feishu | third_party)
- providerUserId: varchar(255)
- metadata: jsonb
- isPrimary: boolean
- createdAt: timestamp
- UNIQUE(provider, providerUserId)
```

#### 3. tickets（工单表）

```sql
- id: varchar(20) primary key
- title: varchar(500)
- description: jsonb (TipTap JSON)
- module: varchar(100)
- area: varchar(100)
- status: enum(pending, in_progress, resolved, scheduled)
- priority: enum(low, medium, high, urgent)
- category: enum(bug, feature, question, other)
- customerId: integer references users(id)
- agentId: integer references users(id)
- createdAt: timestamp
- updatedAt: timestamp
```

#### 4. chat_messages（聊天消息表）

```sql
- id: serial primary key
- ticketId: varchar(20) references tickets(id)
- senderId: integer references users(id)
- content: jsonb (TipTap JSON)
- isInternal: boolean default false
- isWithdrawn: boolean default false
- createdAt: timestamp
```

#### 5. message_read_status（消息已读状态表）

```sql
- id: serial primary key
- messageId: integer references chat_messages(id)
- userId: integer references users(id)
- readAt: timestamp
- UNIQUE(messageId, userId)
```

#### 6. ticket_history（工单历史表）

```sql
- id: serial primary key
- ticketId: varchar(20) references tickets(id)
- type: enum(create, transfer, upgrade, update, first_reply, join, category)
- operatorId: integer references users(id)
- meta: integer | string | jsonb
- description: text
- createdAt: timestamp
```

#### 7. technicians_to_tickets（技术人员关联表）

```sql
- id: serial primary key
- userId: integer references users(id)
- ticketId: varchar(20) references tickets(id)
- UNIQUE(userId, ticketId)
```

#### 8. message_feedback（消息反馈表）

```sql
- id: serial primary key
- messageId: integer references chat_messages(id)
- userId: integer references users(id)
- ticketId: varchar(20) references tickets(id)
- feedbackType: enum(like, dislike)
- dislikeReasons: text[]
- feedbackComment: text
- hasComplaint: boolean
- createdAt: timestamp
- updatedAt: timestamp
- UNIQUE(messageId, userId)
```

#### 9. staff_feedback（员工反馈表）

```sql
- id: serial primary key
- ticketId: varchar(20) references tickets(id)
- evaluatorId: integer references users(id)
- evaluatedId: integer references users(id)
- feedbackType: enum(like, dislike)
- dislikeReasons: text[]
- feedbackComment: text
- hasComplaint: boolean
- createdAt: timestamp
- updatedAt: timestamp
- UNIQUE(ticketId, evaluatorId, evaluatedId)
```

#### 10. ticket_feedback（工单反馈表）

```sql
- id: serial primary key
- ticketId: varchar(20) references tickets(id) unique
- userId: integer references users(id)
- satisfactionRating: integer (1-5)
- dislikeReasons: text[]
- feedbackComment: text
- hasComplaint: boolean
- createdAt: timestamp
- updatedAt: timestamp
```

#### 11. knowledge_base（知识库表）

```sql
- id: serial primary key
- sourceType: enum(favorited_conversation, ticket, document)
- sourceId: varchar(255)
- content: text
- embedding: vector(1536) -- pgvector 类型
- metadata: jsonb
- weight: float default 1.0
- createdAt: timestamp
```

#### 12. favorited_conversations_knowledge（收藏对话知识库）

```sql
- id: serial primary key
- ticketId: varchar(20) references tickets(id) unique
- messageIds: integer[]
- favoritedBy: integer references users(id)
- syncStatus: enum(pending, processing, completed, failed)
- syncedAt: timestamp
- createdAt: timestamp
- updatedAt: timestamp
```

#### 13. handoff_records（转人工记录表）

```sql
- id: serial primary key
- ticketId: varchar(20) references tickets(id)
- handoffReason: text
- priority: varchar(50)
- sentiment: varchar(50)
- notificationSent: boolean default false
- createdAt: timestamp
```

---

## 错误处理

### 标准错误响应

```json
{
  "code": "number (HTTP status code)",
  "timeUTC": "string (UTC time)",
  "message": "string (error message)",
  "cause": "any? (仅开发环境)",
  "stack": "string? (仅开发环境)"
}
```

### 常见错误码

- `400`: 请求参数错误
- `401`: 未认证或 token 过期
- `403`: 权限不足
- `404`: 资源未找到
- `409`: 资源冲突（如用户已存在）
- `422`: 数据验证失败
- `500`: 服务器内部错误

### 特殊错误处理

- **Zod 验证错误**: 返回 422，message 包含具体字段错误
- **HTTPException**: 使用指定的状态码和消息
- **ValidationError**: 返回 422，message 为自定义验证错误

---

## 实时通信机制

### WebSocket 连接管理

#### 连接状态

```typescript
interface ConnectionState {
  clientId: UUID;
  userId: number;
  role: userRoleType;
  isAlive: boolean;
}
```

#### 房间管理

- 每个工单对应一个房间（roomId = ticketId）
- 支持多客户端同时在线
- 客户端断线自动清理

#### 心跳机制

- 客户端定期发送 `heartbeat`
- 服务器响应 `heartbeat_ack`
- 超时未响应标记为 `isAlive=false`

### SSE（Server-Sent Events）

用于推送未读消息和通知：

```
GET /api/chat/unread
Accept: text/event-stream
```

**事件类型**:

- `new_message`: 新消息通知
- `heartbeat`: 保持连接活跃

**使用场景**:

- 用户在其他页面时接收消息通知
- 多工单消息监听

---

## 限流策略

### 反馈接口

- 窗口: 5 分钟
- 限制: 300 次
- Key: `feedback-{userId}-{ip}`

### 文件上传

- 窗口: 15 分钟
- 限制: 50 次（仅客户）
- Key: `customer-{userId}-{ip}`

### 其他接口

- 暂无全局限流
- 根据需要可添加自定义限流

---

## 认证与授权最佳实践

### Token 管理

1. **获取 Token**: 通过登录接口获取
2. **存储**: 存储在本地（localStorage/sessionStorage）
3. **使用**: 在 `Authorization` header 中携带 `Bearer {token}`
4. **刷新**: Token 过期后需重新登录（30 天有效期）

### 权限校验

```
接口层 (Middleware)
    ↓
authMiddleware (验证 token)
    ↓
roleMiddleware (验证角色)
    ↓
业务逻辑 (数据权限校验)
```

### 数据权限

- **客户**: 只能访问自己的工单和消息
- **员工**: 可访问所有工单，但不能访问其他员工的私人信息
- **管理员**: 全部权限

---

## OpenAPI 规范

### 访问 API 文档

```
GET /api/reference
```

访问 Scalar UI 文档界面

### 获取 OpenAPI JSON

```
GET /api/openapi.json
```

获取完整的 OpenAPI 3.0 规范

### 标签分类

- **User**: 用户相关接口
- **Ticket**: 工单相关接口
- **Chat**: 聊天相关接口
- **Admin**: 管理员接口
- **Feishu**: 飞书集成
- **Feedback**: 反馈接口
- **KB**: 知识库接口
- **File**: 文件接口
- **Playground**: 测试接口（非生产）

---

## 开发建议

### 1. 类型安全

- 使用 `AppType` 导出的类型（RPC 类型安全）
- 前端通过 Hono RPC Client 调用 API

```typescript
import { hc } from "hono/client";
import type { AppType } from "server/api";

const client = hc<AppType>("/api");
```

### 2. 错误处理

```typescript
try {
  const res = await client.user.info.$get();
  if (res.ok) {
    const data = await res.json();
    // 处理数据
  } else {
    const error = await res.json();
    // 处理错误
  }
} catch (error) {
  // 处理网络错误
}
```

### 3. WebSocket 客户端

```typescript
const token = await getWsToken();
const ws = new WebSocket(
  `ws://localhost:3000/api/chat/ws?token=${token}&ticketId=${ticketId}`
);

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  switch (message.type) {
    case "new_message":
      handleNewMessage(message);
      break;
    case "user_typing":
      showTypingIndicator(message.userId);
      break;
    // ...
  }
};
```

### 4. SSE 客户端

```typescript
const eventSource = new EventSource("/api/chat/unread", {
  headers: {
    Authorization: `Bearer ${token}`,
  },
});

eventSource.addEventListener("new_message", (event) => {
  const data = JSON.parse(event.data);
  showNotification(data);
});
```

---

## 部署与配置

### 环境变量

#### 必需配置

```env
# 数据库
DATABASE_URL=postgresql://user:pass@host:5432/tentix

# 加密密钥
CRYPTO_KEY=your-32-byte-hex-key

# MinIO/S3
MINIO_ENDPOINT=http://minio:9000
MINIO_ACCESS_KEY=minioadmin
MINIO_SECRET_KEY=minioadmin
MINIO_BUCKET=tentix

# AI 配置
OPENAI_API_KEY=sk-xxx
OPENAI_BASE_URL=https://api.openai.com/v1
```

#### 可选配置

```env
# 平台
TARGET_PLATFORM=default # 或 sealos
NODE_ENV=production

# 第三方登录
THIRD_PARTY_TOKEN=your-jwt-secret
THIRD_PARTY_API=https://your-api.com/verify

# Sealos
SEALOS_APP_TOKEN=your-sealos-token

# 飞书
FEISHU_APP_ID=cli_xxx
FEISHU_APP_SECRET=xxx
FEISHU_CHAT_ID=oc_xxx

# AI 限制
MAX_AI_RESPONSES_PER_TICKET=10

# 注册控制
DISABLE_REGISTER=false
```

### 数据库初始化

```bash
cd server
bun run migrate        # 执行迁移
bun run script/initDB.ts   # 初始化用户
bun run seed          # 生成测试数据（可选）
```

### 启动服务

```bash
# 开发环境
bun run dev

# 生产环境
bun run build
bun run start
```

---

## 附录

### A. TipTap JSON 格式

消息内容使用 TipTap 编辑器的 JSON 格式：

```json
{
  "type": "doc",
  "content": [
    {
      "type": "paragraph",
      "content": [
        {
          "type": "text",
          "text": "Hello world"
        }
      ]
    }
  ]
}
```

支持的节点类型：

- `paragraph`: 段落
- `heading`: 标题
- `bulletList` / `orderedList`: 列表
- `codeBlock`: 代码块
- `image`: 图片
- `mention`: @提及

### B. 工单 ID 生成规则

工单 ID 格式: `YYYYMMDD-xxxxx`

- 前 8 位: 日期（YYYYMMDD）
- 中间: 连字符（-）
- 后 5 位: 当天序号（00001-99999）

### C. 缓存机制

项目使用多级缓存：

1. **全局缓存** (`global.*`):

   - `staffMap`: 员工信息映射
   - `cryptoKey`: 加密密钥
   - `i18n`: 国际化实例

2. **内存缓存** (NodeCache):

   - AI 响应计数
   - 飞书用户信息
   - OAuth state 验证

3. **数据库缓存**:
   - 工单成员信息
   - 消息已读状态

### D. 国际化

支持语言：

- `zh-CN`: 简体中文
- `en-US`: 英文

语言检测：

1. `Accept-Language` header
2. 查询参数 `?lang=`
3. 默认: zh-CN

### E. 日志与监控

#### 日志级别

- `logInfo`: 信息日志
- `logError`: 错误日志

#### 生产环境优化

- 只记录错误和慢请求（>1000ms）
- 不记录请求开始日志

### F. WebSocket 关闭码

```typescript
enum WS_CLOSE_CODE {
  UNAUTHORIZED = 4001,
  POLICY_VIOLATION = 4003,
  SERVER_ERROR = 4500,
}
```

---

## 总结

Tentix 是一个功能完善的 AI 客服系统，具有以下特点：

1. **模块化设计**: 清晰的模块划分，易于扩展
2. **类型安全**: 全栈 TypeScript + RPC 类型推断
3. **实时通信**: WebSocket + SSE 双管齐下
4. **AI 驱动**: 基于 LangGraph 的智能回复
5. **多租户支持**: 灵活的身份认证系统
6. **完善的权限**: 细粒度的角色权限控制
7. **可扩展性**: 支持多种第三方集成

---

## 文档编写规范建议

在生成 Tentix 文档站点时，建议：

1. **按模块组织**: 每个 API 模块一个独立页面
2. **提供示例**: 每个接口提供完整的请求/响应示例
3. **交互式测试**: 集成 Swagger/Scalar UI
4. **流程图**: 使用 Mermaid 展示复杂流程（如 AI 回复、工单流转）
5. **版本控制**: 标注 API 版本和变更历史
6. **最佳实践**: 提供常见场景的实现指南
7. **FAQ**: 整理常见问题和解决方案
8. **错误码大全**: 详细列出所有错误码及处理建议

---

**文档生成日期**: 2025-10-23
**Tentix 版本**: 1.0.0
**文档维护**: 基于 `/server/api` 源码分析生成
