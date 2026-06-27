/* ============================================
   MCP 工具定义和处理逻辑
   ============================================ */

const previewStore = require('../sandbox/preview');

/**
 * 工具定义列表（供 MCP server 使用）
 */
const toolDefinitions = [
  {
    name: 'preview_code',
    description: '将前端代码推送到 Web 预览渲染',
    inputSchema: {
      type: 'object',
      properties: {
        html: { type: 'string', description: 'HTML 内容' },
        css: { type: 'string', description: 'CSS 样式' },
        js: { type: 'string', description: 'JavaScript 代码' },
        framework: { type: 'string', description: '框架类型（可选）' }
      },
      required: ['html']
    }
  },
  {
    name: 'get_user_edits',
    description: '获取用户在修改线中的所有修改标签',
    inputSchema: { type: 'object', properties: {} }
  },
  {
    name: 'get_templates',
    description: '获取可用模板列表',
    inputSchema: {
      type: 'object',
      properties: {
        category: { type: 'string', description: '模板分类（可选）' }
      }
    }
  },
  {
    name: 'apply_template',
    description: '应用模板到当前项目',
    inputSchema: {
      type: 'object',
      properties: {
        templateId: { type: 'string', description: '模板 ID' },
        customizations: { type: 'object', description: '自定义配置（可选）' }
      },
      required: ['templateId']
    }
  },
  {
    name: 'get_screenshot',
    description: '获取当前预览截图',
    inputSchema: {
      type: 'object',
      properties: {
        width: { type: 'number', description: '截图宽度' },
        height: { type: 'number', description: '截图高度' }
      }
    }
  }
];

/**
 * 处理工具调用
 */
function handleToolCall(name, args, broadcast) {
  switch (name) {
    case 'preview_code': {
      const code = {
        html: args.html || '',
        css: args.css || '',
        js: args.js || '',
        framework: args.framework || 'vanilla'
      };
      previewStore.save(code);
      // 通过 WebSocket 推送到前端
      broadcast('preview_code', code);
      return { success: true, previewId: previewStore.getLatestId() };
    }

    case 'get_user_edits': {
      // 返回暂存的用户编辑（后续从 WebSocket 会话获取）
      return { modifications: previewStore.getUserEdits() };
    }

    case 'get_templates': {
      const templates = previewStore.getTemplates(args.category);
      return { templates };
    }

    case 'apply_template': {
      const code = previewStore.applyTemplate(args.templateId, args.customizations);
      if (!code) return { success: false, error: '模板不存在: ' + args.templateId };
      broadcast('preview_code', code);
      return { success: true, previewId: previewStore.getLatestId() };
    }

    case 'get_screenshot': {
      // MVP 阶段返回占位
      return { imageBase64: '', note: '截图功能将在后续版本实现' };
    }

    default:
      return { error: '未知工具: ' + name };
  }
}

module.exports = { toolDefinitions, handleToolCall };
