/* ============================================
   单个标签组件 — 序号圆点、卡片、状态、动画
   ============================================ */
window.FPModTag = (function () {
  /**
   * 创建标签 DOM
   * @param {object} mod 修改标签数据
   * @param {number} index 序号
   * @returns {HTMLElement}
   */
  function _create(mod, index) {
    var el = document.createElement('div');
    el.className = 'modtag fadeSlideIn';
    el.dataset.id = mod.id;
    el.style.animationDelay = (index * 0.06) + 's';

    el.innerHTML = ''
      + '<div class="modtag-dot">' + (index + 1) + '</div>'
      + '<div class="modtag-card">'
      +   '<div class="modtag-title">' + _escapeHtml(mod.title || '未命名修改') + '</div>'
      +   '<div class="modtag-status modtag-status--' + mod.status + '">' + _statusLabel(mod.status) + '</div>'
      +   '<button class="modtag-remove" title="删除">×</button>'
      + '</div>';

    return el;
  }

  function _statusLabel(status) {
    var map = {
      pending: '待发送',
      sending: '处理中',
      done: '已完成',
      error: '出错'
    };
    return map[status] || status;
  }

  function _escapeHtml(str) {
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  /**
   * 更新标签 DOM 状态
   */
  function _updateStatus(el, status) {
    if (!el) return;
    var badge = el.querySelector('.modtag-status');
    if (badge) {
      badge.className = 'modtag-status modtag-status--' + status;
      badge.textContent = _statusLabel(status);
    }
  }

  return {
    create: _create,
    updateStatus: _updateStatus
  };
})();
