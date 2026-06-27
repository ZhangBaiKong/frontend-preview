/* ============================================
   单个标签组件 — 序号圆点、卡片、状态、动画
   ============================================ */
window.FPModTag = (function () {

  var STATUS_LABEL = {
    pending:    '待发送',
    processing: '处理中',
    sent:       '已发送',
    applied:    '已应用',
    reverted:   '已撤回'
  };

  /**
   * 创建标签 DOM
   * @param {object} mod  标签数据 { id, label, detail, bindSelector, status, order }
   * @param {number} index  序号（0-based）
   * @returns {HTMLElement}
   */
  function create(mod, index) {
    var el = document.createElement('div');
    el.className = 'modtag modtag--' + mod.status;
    el.dataset.id = mod.id;
    el.draggable = true;
    el.style.animationDelay = (index * 0.06) + 's';

    // ---- 序号圆点 ----
    var dot = document.createElement('div');
    dot.className = 'modtag-dot';
    dot.textContent = (index + 1);

    // applied 状态用 ::after 显示 ✓，所以清空文字
    if (mod.status === 'applied') {
      dot.textContent = '';
    }

    // ---- 卡片 ----
    var card = document.createElement('div');
    card.className = 'modtag-card';

    // 删除按钮
    var removeBtn = document.createElement('button');
    removeBtn.className = 'modtag-remove';
    removeBtn.title = '删除';
    removeBtn.innerHTML = '&times;';
    card.appendChild(removeBtn);

    // 标签文字（最多 2 行截断）
    var label = document.createElement('div');
    label.className = 'modtag-label';
    label.textContent = mod.label || '未命名修改';
    card.appendChild(label);

    // 绑定选择器（可选）
    if (mod.bindSelector) {
      var sel = document.createElement('div');
      sel.className = 'modtag-selector';
      sel.textContent = mod.bindSelector;
      card.appendChild(sel);
    }

    // 详细说明（可选）
    if (mod.detail) {
      var detail = document.createElement('div');
      detail.className = 'modtag-detail';
      detail.textContent = mod.detail;
      card.appendChild(detail);
    }

    // 状态文字
    var statusEl = document.createElement('div');
    statusEl.className = 'modtag-status';
    statusEl.textContent = STATUS_LABEL[mod.status] || mod.status;
    card.appendChild(statusEl);

    el.appendChild(dot);
    el.appendChild(card);
    return el;
  }

  /**
   * 更新已有标签 DOM 的状态
   */
  function updateStatus(el, status) {
    if (!el) return;
    // 移除旧状态类，添加新状态类
    el.className = el.className.replace(/modtag--\w+/g, '').trim() + ' modtag--' + status;

    var dot = el.querySelector('.modtag-dot');
    if (dot) {
      dot.textContent = (status === 'applied') ? '' : dot.dataset.num || '';
    }

    var statusEl = el.querySelector('.modtag-status');
    if (statusEl) {
      statusEl.textContent = STATUS_LABEL[status] || status;
    }
  }

  return {
    create: create,
    updateStatus: updateStatus
  };
})();
