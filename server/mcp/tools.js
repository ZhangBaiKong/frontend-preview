/* ============================================
   MCP 工具定义和处理逻辑
   5 个核心工具：preview_code / get_user_edits / get_templates / apply_template / get_screenshot
   ============================================ */

const crypto = require('crypto');
const previewStore = require('../sandbox/preview');

/**
 * 工具定义列表（MCP tools/list 返回）
 */
const toolDefinitions = [
  {
    name: 'preview_code',
    description: '将前端代码推送到 Web 前端实时渲染预览。Agent 生成 HTML/CSS/JS 后调用此工具，代码会通过 WebSocket 推送给浏览器中的 iframe 渲染。',
    inputSchema: {
      type: 'object',
      properties: {
        html:  { type: 'string', description: 'HTML 内容' },
        css:   { type: 'string', description: 'CSS 样式（可选）' },
        js:    { type: 'string', description: 'JavaScript 代码（可选）' },
        framework: { type: 'string', description: '框架类型：vanilla / react / vue（MVP 仅支持 vanilla）' }
      },
      required: ['html']
    }
  },
  {
    name: 'get_user_edits',
    description: '获取用户在修改线中添加的所有修改标签。每个标签包含描述、详细说明、绑定选择器和状态。Agent 用此工具获取用户的修改反馈。',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'get_templates',
    description: '获取可用的内置模板列表。可按分类过滤。',
    inputSchema: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          enum: ['page', 'component', 'theme'],
          description: '模板分类（可选）：page=页面模板 / component=组件模板 / theme=主题模板'
        }
      }
    }
  },
  {
    name: 'apply_template',
    description: '应用一个内置模板到当前预览。获取模板代码后推送给前端渲染。可通过 customizations 覆盖部分内容。',
    inputSchema: {
      type: 'object',
      properties: {
        templateId:      { type: 'string', description: '模板 ID（通过 get_templates 获取）' },
        customizations:  { type: 'object', description: '自定义覆盖（可选）：{ html?, css?, js? }' }
      },
      required: ['templateId']
    }
  },
  {
    name: 'get_screenshot',
    description: '获取当前 Web 前端预览的截图（base64 PNG）。MVP 阶段由前端 canvas 截图后通过 WebSocket 返回。',
    inputSchema: {
      type: 'object',
      properties: {
        width:  { type: 'number', description: '截图宽度（默认 1280）' },
        height: { type: 'number', description: '截图高度（默认 800）' }
      }
    }
  }
];

/**
 * 创建工具处理器（需要共享状态：broadcast 函数 + 用户编辑数据）
 */
function createToolHandler(sharedState) {
  /**
   * 处理单个工具调用
   * @param {string} name  工具名称
   * @param {object} args  工具参数
   * @returns {object}     工具返回结果
   */
  return function handleToolCall(name, args) {
    switch (name) {

      /* ---------- 工具 1: preview_code ---------- */
      case 'preview_code': {
        const code = {
          html: args.html || '',
          css:  args.css  || '',
          js:   args.js   || '',
          framework: args.framework || 'vanilla'
        };
        const previewId = 'preview_' + crypto.randomUUID().slice(0, 8);
        previewStore.save({ id: previewId, ...code });

        // 推送到 Web 前端
        sharedState.broadcast('preview_code', code);

        return { success: true, previewId };
      }

      /* ---------- 工具 2: get_user_edits ---------- */
      case 'get_user_edits': {
        const edits = sharedState.getUserEdits();
        return { modifications: edits };
      }

      /* ---------- 工具 3: get_templates ---------- */
      case 'get_templates': {
        const templates = previewStore.getTemplates(args.category);
        return { templates };
      }

      /* ---------- 工具 4: apply_template ---------- */
      case 'apply_template': {
        const tpl = previewStore.getTemplateById(args.templateId);
        if (!tpl) {
          return { success: false, error: '模板不存在: ' + args.templateId };
        }
        const code = Object.assign({}, tpl.code);
        // 应用自定义覆盖
        if (args.customizations) {
          if (args.customizations.html) code.html = args.customizations.html;
          if (args.customizations.css)  code.css  = args.customizations.css;
          if (args.customizations.js)   code.js   = args.customizations.js;
        }
        const previewId = 'preview_' + crypto.randomUUID().slice(0, 8);
        previewStore.save({ id: previewId, ...code });
        sharedState.broadcast('preview_code', code);

        return { success: true, previewId };
      }

      /* ---------- 工具 5: get_screenshot ---------- */
      case 'get_screenshot': {
        // MVP：通知前端截图，前端通过 WS 返回 base64
        const width  = args.width  || 1280;
        const height = args.height || 800;
        const requestId = 'ss_' + Date.now();

        // 发送截图请求到前端
        sharedState.broadcast('screenshot_request', { requestId, width, height });

        // 注册一次性回调等待前端返回
        return new Promise((resolve) => {
          const timeout = setTimeout(() => {
            sharedState.unregisterScreenshotCallback(requestId);
            resolve({ imageBase64: '', note: '截图超时（5s），请确认前端已打开预览' });
          }, 5000);

          sharedState.registerScreenshotCallback(requestId, (base64) => {
            clearTimeout(timeout);
            resolve({ imageBase64: base64, width, height });
          });
        });
      }

      default:
        throw new Error('未知工具: ' + name);
    }
  };
}

module.exports = { toolDefinitions, createToolHandler };