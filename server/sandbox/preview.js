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
    category: 'basic',
    description: '一个空白的 HTML 页面',
    code: { html: '<h1>Hello World</h1>', css: 'body { font-family: sans-serif; padding: 40px; }', js: '' }
  },
  {
    id: 'landing',
    name: '着陆页',
    category: 'basic',
    description: '简单的着陆页模板',
    code: {
      html: '<header><h1>欢迎使用</h1><p>这是一个着陆页模板</p></header><main><section><h2>特性</h2><ul><li>简洁</li><li>快速</li><li>响应式</li></ul></section></main><footer><p>&copy; 2026</p></footer>',
      css: 'body{margin:0;font-family:sans-serif;color:#333}header{background:#4a6cf7;color:#fff;padding:60px 20px;text-align:center}main{max-width:800px;margin:0 auto;padding:40px 20px}footer{text-align:center;padding:20px;color:#666}',
      js: ''
    }
  },
  {
    id: 'dashboard',
    name: '仪表盘',
    category: 'admin',
    description: '简单的仪表盘布局',
    code: {
      html: '<div class="dashboard"><aside class="sidebar"><h2>菜单</h2><ul><li>概览</li><li>数据</li><li>设置</li></ul></aside><main class="content"><h1>仪表盘</h1><div class="cards"><div class="card"><h3>访问量</h3><p>1,234</p></div><div class="card"><h3>用户数</h3><p>567</p></div><div class="card"><h3>转化率</h3><p>12%</p></div></div></main></div>',
      css: '*{margin:0;box-sizing:border-box}body{font-family:sans-serif}.dashboard{display:flex;min-height:100vh}.sidebar{width:200px;background:#1a1a2e;color:#fff;padding:20px}.sidebar ul{list-style:none;margin-top:16px}.sidebar li{padding:8px 0;cursor:pointer}.content{flex:1;padding:24px;background:#f5f5f5}.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:24px}.card{background:#fff;padding:20px;border-radius:8px;box-shadow:0 2px 4px rgba(0,0,0,0.1)}',
      js: ''
    }
  }
];

module.exports = {
  /** 保存预览代码 */
  save(code) {
    _previewId++;
    _latestPreview = { id: 'preview_' + _previewId, code, timestamp: Date.now() };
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
    return _templates;
  },

  /** 应用模板 */
  applyTemplate(templateId, customizations) {
    const tpl = _templates.find(t => t.id === templateId);
    if (!tpl) return null;
    let code = Object.assign({}, tpl.code);
    // 应用自定义配置（简单覆盖）
    if (customizations) {
      if (customizations.html) code.html = customizations.html;
      if (customizations.css) code.css = customizations.css;
      if (customizations.js) code.js = customizations.js;
    }
    return this.save(code).code;
  }
};
