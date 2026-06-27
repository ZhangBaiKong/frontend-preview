/* ============================================
   修改线 — 标签列表渲染、拖拽排序、发送模式
   ============================================ */
window.FPModLine = (function () {
  var _track = null;
  var _countEl = null;
  var _dragState = null;

  function _init() {
    _track = document.getElementById('modlineTrack');
    _countEl = document.getElementById('modlineCount');

    // 监听 store 变更
    FPStore.subscribe(_render);

    // 添加按钮
    var btnAdd = document.getElementById('btnAddMod');
    if (btnAdd) {
      btnAdd.addEventListener('click', function () {
        FPStore.add({ title: '新修改' });
      });
    }

    // 发送按钮
    var btnSend = document.getElementById('btnSend');
    if (btnSend) {
      btnSend.addEventListener('click', _handleSend);
    }

    // 删除委托
    if (_track) {
      _track.addEventListener('click', function (e) {
        var btn = e.target.closest('.modtag-remove');
        if (!btn) return;
        var tag = btn.closest('.modtag');
        if (!tag) return;
        FPStore.remove(tag.dataset.id);
      });
    }

    console.log('[FPModLine] 已初始化');
  }

  function _render() {
    var mods = FPStore.getAll();
    if (!_track) return;

    // 保留添加按钮
    var btnAdd = _track.querySelector('.btn-add');

    // 清空标签
    _track.querySelectorAll('.modtag').forEach(function (el) { el.remove(); });

    // 重新渲染
    mods.forEach(function (mod, i) {
      var el = FPModTag.create(mod, i);
      _track.insertBefore(el, btnAdd);
    });

    // 更新计数
    if (_countEl) {
      _countEl.textContent = mods.length + ' 个修改';
    }
  }

  function _handleSend() {
    var mods = FPStore.getAll();
    if (mods.length === 0) return;

    var mode = document.querySelector('input[name="sendMode"]:checked');
    var isParallel = !mode || mode.value === 'parallel';

    // 标记为 sending
    mods.forEach(function (m) {
      FPStore.update(m.id, { status: 'sending' });
    });

    // 通过 WebSocket 发送
    FPWS.send('user_edits', {
      mode: isParallel ? 'parallel' : 'sequential',
      modifications: mods
    });

    console.log('[FPModLine] 已发送', mods.length, '个修改，模式:', isParallel ? '全部' : '顺序');
  }

  return {
    init: _init,
    render: _render
  };
})();
