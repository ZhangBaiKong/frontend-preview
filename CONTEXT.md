# 前端预览 — 项目上下文

## 这个项目是什么

"前端预览"是一个 AI Agent 的前端视觉反馈工具。

核心问题：当 AI Agent（如 Codex、Claude）生成前端代码后，用户需要把代码复制到本地才能看到效果，
这个过程是断裂的——用户看不到、改不了、反馈不了。

前端预览解决这个问题：
- AI 生成代码后，直接在浏览器中实时渲染预览
- 用户在预览中点击元素，直接修改属性、编辑代码
- 每次修改以"标签"形式沉淀在一条"修改线"上，有序号、有状态
- 用户把修改线上的修改发回给 AI，AI 调整代码，预览刷新，形成闭环

## 技术栈

- 前端：纯 HTML + CSS + JavaScript（不用 React/Vue，MVP 阶段零依赖）
- 代码运行：iframe sandbox（HTML/CSS/JS）→ 后续升级为 WebContainer（支持 React/Vue）
- 后端：Node.js + Express
- 通信：WebSocket（前端 ↔ Server），MCP 协议（Server ↔ Agent）
- 字体：Inter（界面）+ JetBrains Mono（代码），通过 Google Fonts CDN 加载

## 目录结构

frontend-preview/
├── web/                    # 前端 Web 应用（浏览器直接打开可用）
│   ├── index.html          # 主页面
│   ├── css/
│   │   ├── main.css        # 全局样式、CSS 变量、布局
│   │   ├── preview.css     # 预览区样式
│   │   ├── panel.css       # 右侧面板样式
│   │   ├── modline.css     # 修改线样式
│   │   └── modal.css       # 弹窗和浮窗样式
│   ├── js/
│   │   ├── app.js          # 主入口，初始化所有模块
│   │   ├── preview.js      # 预览区（iframe sandbox 渲染、设备切换、元素选中）
│   │   ├── panel.js        # 右侧面板（代码编辑、属性编辑、自然语言输入）
│   │   ├── modline.js      # 修改线（标签列表渲染、拖拽排序、发送模式）
│   │   ├── modtag.js       # 单个标签组件（序号圆点、卡片、状态、动画）
│   │   ├── store.js        # 状态管理（modifications 数组、CRUD、快照栈）
│   │   ├── modal.js        # 添加标签弹窗
│   │   ├── inlineEdit.js   # 标签内联编辑浮窗
│   │   └── ws.js           # WebSocket 客户端（连接 MCP Server）
├── server/                 # MCP Server
│   ├── index.js            # Express + WebSocket 入口，端口 3000
│   ├── mcp/
│   │   ├── server.js       # MCP 协议实现（initialize / tools/list / tools/call）
│   │   └── tools.js        # 工具定义和处理逻辑
│   └── sandbox/
│       └── preview.js      # 预览代码存储和分发
├── test-flow.js            # 端到端测试脚本
├── CONTEXT.md              # 本文件
├── package.json
├── .gitignore
└── README.md

## 界面布局

页面分为四层（从上到下）：

1. 顶栏（48px）：项目名 + 设备切换（桌面/平板/手机）+ 模板库 + 设置
2. 主区域（flex:1）：
   - 左侧：预览区（iframe 渲染 AI 生成的代码，可切换设备宽度）
   - 右侧：380px 面板（三个 tab：代码编辑 / 编辑指令 / 属性面板）
3. 修改线区域：
   - 头部：标题 + 修改计数 + 发送模式选择（顺序/全部 radio）+ 发送按钮
   - 内容：水平滚动的标签轨道，每个标签有序号圆点 + 卡片 + 连接线
   - 末尾有 "+ 添加修改" 按钮
4. 时间线区域（预留）：标题 + 占位节点，暂不实现

## 核心概念

### 修改线 (Modification Line)

修改线是这个产品的核心创新。它把用户对前端的每次修改变成一个"标签"：

标签数据结构：
{
  id: string,           // 唯一 ID
  label: string,        // 自然语言描述，如"把按钮背景改为红色"
  detail: string,       // 补充说明（可选）
  bindSelector: string, // 绑定的 CSS 选择器（可选，用户在预览区点选元素时生成）
  status: 'pending' | 'processing' | 'sent' | 'applied' | 'reverted',
  order: number         // 排序位置（决定发送顺序）
}

标签状态流转：
pending（待发送）→ processing（AI 处理中）→ sent（已发送）→ applied（已应用）→ reverted（已回退）
任何阶段都可删除，applied 状态删除会触发回退。

标签序号：从 ① 开始，支持拖拽重排，序号自动重新编号。
序号圆点颜色：pending=蓝色，processing=紫色脉冲，sent=黄色，applied=绿色实心✓，reverted=灰色。

### 两种发送模式

全部发送：所有 pending 标签一次性打包发给 AI，适合多个独立修改。
顺序发送：按序号逐个发送，当前标签处理完用户确认后再发下一个，适合有依赖关系的修改。

### 回退机制

使用代码快照栈：每次应用修改前保存完整代码快照。
删除已应用的标签时，回退到该标签应用前的快照，重新应用剩余标签。

### 代码在用户浏览器内运行

MVP 使用 iframe sandbox + srcdoc，零服务端成本。
后续升级为 StackBlitz WebContainer，支持 React/Vue 和 npm 依赖。

## 设计规范

配色（深色主题）：
- 背景：#0a0a0b / #121214 / #1a1a1e（由深到浅三层）
- 边框：#28282e
- 文字：#eaeaed（主）/ #9494a0（次）/ #555560（弱）
- 强调色：#4a6cf7（蓝，主操作）
- 状态色：#34d399（绿，成功）/ #fbbf24（黄，处理中）/ #f87171（红，危险）/ #a78bfa（紫，AI 处理中）

字体：
- 界面文字：Inter
- 代码和选择器：JetBrains Mono
- 通过 Google Fonts CDN 加载，不用本地字体回退

动画：
- 所有过渡：cubic-bezier(0.4, 0, 0.2, 1)
- 标签入场：fadeSlideIn（从下方 8px 淡入），0.06s 递增延迟
- 标签 hover：translateY(-2px) + box-shadow
- 弹窗：遮罩淡入(0.2s) + 卡片从下方 10px 淡入(0.25s)
- 状态切换：颜色渐变 0.3s
- 处理中：呼吸脉冲动画（box-shadow 循环）

## MCP 工具接口

Agent 可调用的工具：

1. preview_code(html, css, js, framework?) → { success, previewId }
   将代码推送到 Web 前端渲染预览

2. get_user_edits() → { modifications: Tag[] }
   获取用户在修改线中的所有修改标签

3. get_templates(category?) → { templates: Template[] }
   获取可用模板列表

4. apply_template(templateId, customizations?) → { success, previewId }
   应用模板到当前项目

5. get_screenshot(width?, height?) → { imageBase64 }
   获取当前预览截图

## 通信流程

Agent 生成代码 → 调用 preview_code → MCP Server 收到 → 通过 WebSocket 推送给 Web 前端 → iframe 渲染预览
用户在修改线添加标签 → 点击发送 → WebSocket 发送到 MCP Server → Agent 调用 get_user_edits 获取修改 → AI 处理 → 再次调用 preview_code → 预览更新

## 当前开发阶段

MVP 阶段（v0.1.0），目标是跑通完整闭环。

开发步骤：
- Task 0：项目初始化（package.json、目录结构、git）
- Task 1：主界面骨架（布局、顶栏、四层结构）
- Task 2：修改线标签组件（序号、卡片、状态、拖拽排序）
- Task 3：弹窗系统（添加标签弹窗、内联编辑浮窗、删除确认）
- Task 4：预览区（iframe sandbox、设备切换、元素选中）
- Task 5：右侧面板（代码编辑、属性面板、自然语言输入）
- Task 6：发送修改 + 状态流转（全部发送/顺序发送、标签状态动画）
- Task 7：MCP Server 完善（MCP 协议、5 个工具实现、WebSocket 双向通信）
- Task 8：端到端联调（WebSocket 连接、测试脚本、视觉打磨、错误处理）

每完成一个 Task，产出的代码应该是可运行的。用浏览器直接打开 web/index.html 验证前端，
用 npm start 启动 Server 验证后端。

## 注意事项

1. 前端是纯 HTML/CSS/JS，不要引入任何构建工具或框架
2. 所有模块通过 <script> 标签在 index.html 中按顺序加载
3. 模块之间通过 window 对象暴露的全局函数通信（MVP 阶段不用 import/export）
4. CSS 文件在 index.html 的 <head> 中按顺序引入
5. 每个 Task 的代码应该能独立运行，不要引入未实现的依赖
6. 写代码时参考已有的 CSS 变量命名和设计规范，保持视觉一致性