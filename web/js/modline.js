/* ============================================
   修改线 — 渲染、拖拽排序、事件委托
   ============================================ */
window.FPModLine = (function () {
  var _track = null;
  var _countEl = null;

  /* ---- 拖拽状态 ---- */
  var _dragIdx = -1;    // 被拖拽标签的下标
  var _dropIdx = -1;    // 放置目标下标

  /* ================== 初始化 ================== */
  function init() {
    _track  = document.getElementById('modlineTrack');
    _countEl = document.getElementById('modlineCount');

    // 订阅 store 变更 → 重新渲染
    FPStore.subscribe(render);

    // 添加按钮
    var btnAdd = document.getElementById('btnAddMod');
    if (btnAdd) {
      btnAdd.addEventListener('click', function () {
        console.log('[FPModLine] 添加修改 — 弹窗将在 Task 3 实现');
        FPStore.addMod({ label: '新修改' });
      });
    }

    // 发送按钮
    var btnSend = document.getElementById('btnSend');
    if (btnSend) {
      btnSend.addEventListener('click', _handleSend);
    }

    // 事件委托：删除按钮 + 标签点击
    if (_track) {
      _track.addEventListener('click', _onTrackClick);
    }

    console.log('[FPModLine] 已初始化');
  }

  /* ================== 渲染 ================== */
  function render() {
    if (!_track) return;
    var mods = FPStore.getAll();

    // 移除旧标签（保留 .btn-add）
    var old = _track.querySelectorAll('.modtag');
    for (var i = 0; i < old.length; i++) {
      old[i].remove();
    }

    var btnAdd = _track.querySelector('.btn-add');

    // 创建新标签并插入
    for (var j = 0; j < mods.length; j++) {
      var el = FPModTag.create(mods[j], j);
      _track.insertBefore(el, btnAdd);
    }

    // 更新计数
    if (_countEl) {
      _countEl.textContent = mods.length + ' 个修改';
    }
  }

  /* ================== 事件委托 ================== */
  function _onTrackClick(e) {
    // 删除按钮
    var removeBtn = e.target.closest('.modtag-remove');
    if (removeBtn) {
      var tag = removeBtn.closest('.modtag');
      if (tag) FPStore.removeMod(tag.dataset.id);
      return;
    }

    // 标签点击（内联编辑，Task 3 实现）
    var modtag = e.target.closest('.modtag');
    if (modtag) {
      console.log('[FPModLine] 标签点击，内联编辑将在 Task 3 实现 —', modtag.dataset.id);
    }
  }

  /* ================== 拖拽排序 ================== */
  function initDrag() {
    if (!_track) return;

    _track.addEventListener('dragstart', function (e) {
      var tag = e.target.closest('.modtag');
      if (!tag) return;
      _dragIdx = _tagIndex(tag);
      tag.classList.add('modtag--dragging');
      e.dataTransfer.effectAllowed = 'move';
      // Firefox 需要 setData
      e.dataTransfer.setData('text/plain', tag.dataset.id);
    });

    _track.addEventListener('dragover', function (e) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';

      var target = e.target.closest('.modtag');
      if (!target || target.classList.contains('modtag--dragging')) return;

      // 计算放置位置：鼠标在目标左半边 → 前，右半边 → 后
      var rect = target.getBoundingClientRect();
      var midX = rect.left + rect.width / 2;
      var idx = _tagIndex(target);
      _dropIdx = (e.clientX < midX) ? idx : idx + 1;

      // 推移效果：给目标位置添加占位样式
      _clearDropIndicators();
      target.classList.add('modtag--drop-left');
    });

    _track.addEventListener('dragleave', function (e) {
      var tag = e.target.closest('.modtag');
      if (tag) tag.classList.remove('modtag--drop-left');
    });

    _track.addEventListener('drop', function (e) {
      e.preventDefault();
      _clearDropIndicators();

      if (_dragIdx >= 0 && _dropIdx >= 0 && _dragIdx !== _dropIdx) {
        // 因为拖走后原位已空，如果 dropIdx > dragIdx 需要减 1
        var adjustedTo = (_dropIdx > _dragIdx) ? _dropIdx - 1 : _dropIdx;
        FPStore.reorderMods(_dragIdx, adjustedTo);
      }
      _dragIdx = -1;
      _dropIdx = -1;
    });

    _track.addEventListener('dragend', function () {
      _clearDropIndicators();
      // 移除 dragging 样式
      var dragging = _track.querySelector('.modtag--dragging');
      if (dragging) dragging.classList.remove('modtag--dragging');
      _dragIdx = -1;
      _dropIdx = -1;
    });
  }

  function _tagIndex(tag) {
    var tags = _track.querySelectorAll('.modtag');
    for (var i = 0; i < tags.length; i++) {
      if (tags[i] === tag) return i;
    }
    return -1;
  }

  function _clearDropIndicators() {
    if (!_track) return;
    var items = _track.querySelectorAll('.modtag--drop-left');
    for (var i = 0; i < items.length; i++) {
      items[i].classList.remove('modtag--drop-left');
    }
  }

  /* ================== 发送 ================== */
  function _handleSend() {
    var mods = FPStore.getAll();
    if (mods.length === 0) return;

    var modeEl = document.querySelector('input[name="sendMode"]:checked');
    var mode = modeEl ? modeEl.value : 'sequential';

    // 标记 processing
    for (var i = 0; i < mods.length; i++) {
      FPStore.updateMod(mods[i].id, { status: FPStore.STATUS.PROCESSING });
    }

    FPWS.send('user_edits', {
      mode: mode,
      modifications: mods
    });

    console.log('[FPModLine] 已发送', mods.length, '个修改，模式:', mode);
  }

  /* ================== 导出 ================== */
  return {
    init: function () {
      init();
      initDrag();
    },
    render: render
  };
})();
