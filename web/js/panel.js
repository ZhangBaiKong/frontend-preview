/* ============================================
   右侧面板 — Tab 切换、代码编辑、属性面板
   ============================================ */
window.FPPanel = (function () {
  function _init() {
    _initTabs();
    console.log('[FPPanel] 已初始化');
  }

  function _initTabs() {
    var tabContainer = document.querySelector('.panel-tabs');
    var content = document.getElementById('panelContent');
    if (!tabContainer || !content) return;

    tabContainer.addEventListener('click', function (e) {
      var btn = e.target.closest('.panel-tab');
      if (!btn) return;
      var tabName = btn.dataset.tab;

      // 更新 tab 按钮状态
      tabContainer.querySelectorAll('.panel-tab').forEach(function (t) {
        t.classList.remove('active');
      });
      btn.classList.add('active');

      // 切换面板内容
      content.querySelectorAll('.panel-pane').forEach(function (p) {
        p.classList.toggle('active', p.dataset.pane === tabName);
      });
    });
  }

  /**
   * 更新代码面板内容
   * @param {object} code { html, css, js }
   */
  function _setCodeContent(code) {
    var pane = document.querySelector('[data-pane="code"]');
    if (!pane) return;
    pane.innerHTML = '<pre class="code-preview"><code>'
      + _escapeHtml(JSON.stringify(code, null, 2))
      + '</code></pre>';
  }

  function _escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  return {
    init: _init,
    setCodeContent: _setCodeContent
  };
})();
