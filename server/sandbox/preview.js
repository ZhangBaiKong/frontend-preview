/* ============================================
   预览代码存储和分发
   ============================================ */

let _latestPreview = null;
let _previewId = 0;
let _userEdits = [];

// 内置模板
const _templates = [
  {
    id: 'blank',
    name: '空白页面',
    category: 'page',
    description: '一个空白的 HTML 页面，适合从零开始',
    code: {
      html: '<h1 style="font-family:sans-serif;padding:40px;">Hello World</h1>',
      css: 'body { margin: 0; font-family: sans-serif; }',
      js: ''
    }
  },
  {
    id: 'landing',
    name: '着陆页',
    category: 'page',
    description: '简洁的产品着陆页，包含 header、特性列表和 footer',
    code: {
      html: '<header style="background:linear-gradient(135deg,#4a6cf7,#7c3aed);color:#fff;padding:80px 20px;text-align:center;"><h1 style="font-size:2.5rem;margin:0;">欢迎使用</h1><p style="opacity:0.85;margin-top:12px;">一个简洁高效的着陆页模板</p><button style="margin-top:24px;padding:12px 32px;background:#fff;color:#4a6cf7;border:none;border-radius:8px;font-size:16px;cursor:pointer;">立即开始</button></header><main style="max-width:800px;margin:0 auto;padding:60px 20px;"><h2 style="text-align:center;">核心特性</h2><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-top:32px;"><div style="padding:24px;background:#f8f9fa;border-radius:12px;text-align:center;"><h3>?? 快速</h3><p style="color:#666;font-size:14px;">毫秒级热更新</p></div><div style="padding:24px;background:#f8f9fa;border-radius:12px;text-align:center;"><h3>?? 精准</h3><p style="color:#666;font-size:14px;">像素级还原设计稿</p></div><div style="padding:24px;background:#f8f9fa;border-radius:12px;text-align:center;"><h3>?? 协作</h3><p style="color:#666;font-size:14px;">AI Agent 无缝集成</p></div></div></main><footer style="text-align:center;padding:40px;color:#999;font-size:14px;">? 2026 Frontend Preview</footer>',
      css: '*{margin:0;box-sizing:border-box}body{font-family:-apple-system,sans-serif}',
      js: ''
    }
  },
  {
    id: 'dashboard',
    name: '仪表盘',
    category: 'component',
    description: '后台管理仪表盘布局，包含侧边栏和数据卡片',
    code: {
      html: '<div style="display:flex;min-height:100vh;"><aside style="width:220px;background:#1a1a2e;color:#fff;padding:20px;"><h2 style="font-size:16px;opacity:0.7;">管理后台</h2><ul style="list-style:none;margin-top:24px;padding:0;"><li style="padding:10px 12px;border-radius:6px;background:rgba(74,108,247,0.2);color:#4a6cf7;margin-bottom:4px;">?? 概览</li><li style="padding:10px 12px;color:#888;margin-bottom:4px;">?? 用户</li><li style="padding:10px 12px;color:#888;margin-bottom:4px;">?? 数据</li><li style="padding:10px 12px;color:#888;">?? 设置</li></ul></aside><main style="flex:1;padding:24px;background:#f5f5f5;"><h1 style="font-size:20px;">仪表盘</h1><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:24px;"><div style="background:#fff;padding:24px;border-radius:10px;box-shadow:0 1px 3px rgba(0,0,0,0.08);"><div style="color:#888;font-size:12px;">访问量</div><div style="font-size:28px;font-weight:700;margin-top:4px;">12,345</div></div><div style="background:#fff;padding:24px;border-radius:10px;box-shadow:0 1px 3px rgba(0,0,0,0.08);"><div style="color:#888;font-size:12px;">用户数</div><div style="font-size:28px;font-weight:700;margin-top:4px;">1,234</div></div><div style="background:#fff;padding:24px;border-radius:10px;box-shadow:0 1px 3px rgba(0,0,0,0.08);"><div style="color:#888;font-size:12px;">转化率</div><div style="font-size:28px;font-weight:700;margin-top:4px;">8.5%</div></div></div></main></div>',
      css: '*{margin:0;box-sizing:border-box}body{font-family:-apple-system,sans-serif}',
      js: ''
    }
  }
];

module.exports = {
  /** 保存预览代码 */
  save(code) {
    _previewId++;
    _latestPreview = { id: code.id || ('preview_' + _previewId), code, timestamp: Date.now() };
    return _latestPreview;
  },

  /** 获取最新预览 ID */
  getLatestId() {
    return _latestPreview ? _latestPreview.id : null;
  },

  /** 获取最新预览代码 */
  getLatest() {
    return _latestPreview;
  },

  /** 存储用户编辑 */
  setUserEdits(edits) {
    _userEdits = edits;
  },

  /** 获取用户编辑 */
  getUserEdits() {
    return _userEdits;
  },

  /** 获取模板列表 */
  getTemplates(category) {
    if (category) {
      return _templates.filter(t => t.category === category);
    }
    return _templates.map(t => ({
      id: t.id, name: t.name, category: t.category, description: t.description
    }));
  },

  /** 根据 ID 获取模板 */
  getTemplateById(id) {
    return _templates.find(t => t.id === id) || null;
  },

  /** 应用模板（旧版兼容） */
  applyTemplate(templateId, customizations) {
    const tpl = this.getTemplateById(templateId);
    if (!tpl) return null;
    let code = Object.assign({}, tpl.code);
    if (customizations) {
      if (customizations.html) code.html = customizations.html;
      if (customizations.css)  code.css  = customizations.css;
      if (customizations.js)   code.js   = customizations.js;
    }
    return this.save(code).code;
  }
};