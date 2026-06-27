# 前端预览 (Frontend Preview)

AI Agent 前端实时预览与反馈工具。

核心解决的问题：当 AI Agent 生成前端代码后，用户可以直接在浏览器中实时预览效果，通过修改线结构化反馈，形成 AI ↔ 用户的闭环。

## 技术栈

- **前端**：纯 HTML + CSS + JavaScript（MVP 阶段，零依赖）
- **后端**：Node.js + Express
- **通信**：WebSocket（ws 库）
- **协议**：MCP（Model Context Protocol）

## 目录结构

```
frontend-preview/
├── web/                    # 前端 Web 应用
│   ├── index.html          # 主页面
│   ├── css/
│   │   ├── main.css        # 全局样式、CSS 变量、布局
│   │   ├── preview.css     # 预览区样式
│   │   ├── panel.css       # 右侧面板样式
│   │   ├── modline.css     # 修改线样式
│   │   └── modal.css       # 弹窗样式
│   ├── js/
│   │   ├── app.js          # 主入口，初始化所有模块
│   │   ├── preview.js      # 预览区（iframe 渲染、设备切换）
│   │   ├── panel.js        # 右侧面板（代码编辑、属性面板）
│   │   ├── modline.js      # 修改线（标签列表、拖拽排序）
│   │   ├── modtag.js       # 标签组件（序号、卡片、状态）
│   │   ├── store.js        # 状态管理（modifications 数组、CRUD）
│   │   └── ws.js           # WebSocket 客户端
│   └── fonts/              # 本地字体备用
├── server/                 # MCP Server
│   ├── index.js            # Express + WebSocket 入口，端口 3000
│   ├── mcp/
│   │   ├── server.js       # MCP 协议实现
│   │   └── tools.js        # MCP 工具定义
│   └── sandbox/
│       └── preview.js      # 预览代码存储和分发
├── package.json
├── .gitignore
└── README.md
```

## 快速开始

### 安装依赖

```bash
npm install
```

### 启动服务

```bash
npm start
```

服务启动后：
- 前端页面：浏览器打开 `http://localhost:3000`
- WebSocket：自动连接 `ws://localhost:3000`
- MCP 端点：`http://localhost:3000/mcp`

### 开发模式

```bash
npm run dev
```

使用 Node.js `--watch` 模式，代码修改后自动重启。

## 核心概念

### 修改线 (Modification Line)

用户对前端的每次修改以标签形式沉淀在修改线上，有序号、有状态。用户可以把修改发送给 AI，AI 调整代码，预览刷新，形成闭环。

### 通信流程

```
Agent 生成代码 → 调用 preview_code → MCP Server 收到 → WebSocket 推送给前端 → iframe 渲染预览
用户添加标签 → 点击发送 → WebSocket 发送到 MCP Server → Agent 调用 get_user_edits → AI 处理 → 再次调用 preview_code → 预览更新
```

## MCP 工具

| 工具 | 说明 |
|------|------|
| `preview_code(html, css, js)` | 推送代码到前端渲染预览 |
| `get_user_edits()` | 获取用户修改线中的所有标签 |
| `get_templates(category?)` | 获取可用模板列表 |
| `apply_template(templateId)` | 应用模板到当前项目 |
| `get_screenshot(width?, height?)` | 获取当前预览截图 |
