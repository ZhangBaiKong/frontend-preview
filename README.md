# 前端预览 (Frontend Preview)

AI Agent 前端实时预览与反馈工具。

核心解决的问题：当 AI Agent（如 Codex、Claude）生成前端代码后，用户需要把代码复制到本地才能看到效果，这个过程是断裂的——用户看不到、改不了、反馈不了。

**前端预览**解决这个问题：
- AI 生成代码后，直接在浏览器中实时渲染预览
- 用户在预览中点击元素，直接修改属性、编辑代码
- 每次修改以"标签"形式沉淀在一条"修改线"上，有序号、有状态
- 用户把修改线上的修改发回给 AI，AI 调整代码，预览刷新，形成闭环

<!-- TODO: 添加截图 -->
<!-- ![预览截图](./docs/screenshot.png) -->

## 快速开始

### 前置条件

- Node.js >= 18

### 安装依赖

`ash
npm install
`

### 启动服务

`ash
npm start
`

服务启动后：
- 前端页面：浏览器打开 http://localhost:3000
- WebSocket：自动连接 ws://localhost:3000
- MCP 端点（HTTP POST）：http://localhost:3000/mcp

### 开发模式

`ash
npm run dev
`

使用 Node.js --watch 模式，代码修改后自动重启。

### MCP stdio 模式

供 Codex / Claude Desktop 通过 stdio 连接：

`ash
npm run mcp
`

### 端到端测试

`ash
npm start          # 先启动服务器
node server/test-flow.js   # 运行测试脚本
`

## 技术栈

- **前端**：纯 HTML + CSS + JavaScript（无框架，MVP 阶段零依赖）
- **后端**：Node.js + Express
- **通信**：WebSocket（ws 库）
- **协议**：MCP（Model Context Protocol），JSON-RPC 2.0

## 目录结构

`
frontend-preview/
├── web/                    # 前端 Web 应用（浏览器直接打开可用）
│   ├── index.html          # 主页面
│   ├── css/
│   │   ├── main.css        # 全局样式、CSS 变量、布局
│   │   ├── preview.css     # 预览区样式
│   │   ├── panel.css       # 右侧面板样式
│   │   ├── modline.css     # 修改线样式
│   │   └── modal.css       # 弹窗样式
│   ├── js/
│   │   ├── app.js          # 主入口，初始化所有模块
│   │   ├── preview.js      # 预览区（iframe 渲染、设备切换、元素选中）
│   │   ├── panel.js        # 右侧面板（代码编辑、属性面板、编辑指令）
│   │   ├── modline.js      # 修改线（标签列表、拖拽排序、发送）
│   │   ├── modtag.js       # 单个标签组件（序号、卡片、状态动画）
│   │   ├── store.js        # 状态管理（modifications 数组、CRUD、快照）
│   │   ├── modal.js        # 添加标签弹窗
│   │   ├── inlineEdit.js   # 标签内联编辑浮窗
│   │   └── ws.js           # WebSocket 客户端（自动重连）
│   └── fonts/              # 本地字体备用
├── server/                 # MCP Server
│   ├── index.js            # Express + WebSocket + MCP 入口
│   ├── mcp/
│   │   ├── server.js       # MCP 协议（JSON-RPC 2.0，HTTP + stdio）
│   │   └── tools.js        # 5 个 MCP 工具定义和处理
│   ├── sandbox/
│   │   └── preview.js      # 预览代码存储、模板库
│   └── test-flow.js        # 端到端测试脚本
├── package.json
├── .gitignore
├── README.md
└── CONTEXT.md              # 项目上下文（开发用）
`

## 核心概念

### 修改线 (Modification Line)

修改线是这个产品的核心创新。它把用户对前端的每次修改变成一个"标签"，标签有序号、有状态（待发送 → 处理中 → 已发送 → 已应用），支持拖拽排序。

两种发送模式：
- **全部发送**：所有 pending 标签一次性打包发给 AI
- **顺序发送**：按序号逐个发送，当前标签处理完用户确认后再发下一个

### 回退机制

使用代码快照栈：每次应用修改前保存完整代码快照。删除已应用的标签时，回退到该标签应用前的快照，重新应用剩余标签。

### 通信流程

`
Agent 生成代码 → 调用 preview_code → MCP Server 收到 → WebSocket 推送给前端 → iframe 渲染预览
用户添加标签 → 点击发送 → WebSocket 发送到 MCP Server → Agent 调用 get_user_edits → AI 处理 → 再次调用 preview_code → 预览更新
`

## MCP 工具

| 工具 | 说明 |
|------|------|
| preview_code(html, css, js, framework?) | 推送代码到前端渲染预览 |
| get_user_edits() | 获取用户修改线中的所有标签 |
| get_templates(category?) | 获取可用模板列表（page / component） |
| pply_template(templateId, customizations?) | 应用模板到当前项目 |
| get_screenshot(width?, height?) | 获取当前预览截图（base64） |

## 开发说明

### 模块通信

前端模块全部是 IIFE 挂载到 window 对象（如 FPStore、FPPreview 等），通过 <script> 标签顺序加载。模块之间通过 window 全局函数通信。

### 添加新的 MCP 工具

1. 在 server/mcp/tools.js 的 	oolDefinitions 数组中添加工具定义
2. 在 createToolHandler 的 switch 中添加处理逻辑
3. 如果需要与前端通信，使用 sharedState.broadcast(type, payload)
4. 如果需要前端返回数据，使用 sharedState.registerScreenshotCallback 模式

### CSS 变量

所有颜色、字体、动画缓动统一使用 :root 中定义的 CSS 变量，详见 web/css/main.css。

### 设计规范

- 配色：深色主题，三层背景（#0a0a0b / #121214 / #1a1a1e）
- 字体：Inter（界面）+ JetBrains Mono（代码）
- 动画：cubic-bezier(0.4, 0, 0.2, 1)
- 标签入场：fadeSlideIn（从下方 8px 淡入），0.06s 递增延迟

## 已知限制

- MVP 阶段仅支持 vanilla HTML/CSS/JS，不支持 React/Vue 框架
- 代码编辑器使用 textarea 模拟，暂不支持语法高亮
- 截图功能为占位实现，需要 Puppeteer 或 html2canvas 支持完整截图
- 无用户认证，多端连接共享同一修改线
- 预览使用 iframe sandbox，部分需要更高权限的 API 不可用
- 不支持 npm 依赖安装，仅支持内联代码

## License

MIT