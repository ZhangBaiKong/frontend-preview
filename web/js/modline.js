/* ============================================
   修改线 — 渲染、拖拽排序、发送、状态流转
   ============================================ */
window.FPModLine = (function () {
  var _track = null;
  var _countEl = null;
  var _btnSend = null;
  var _isSending = false;      // 正在发送中
  var _sequentialQueue = [];   // 顺序发送队列

  /* ---- 拖拽状态 ---- */
  var _dragIdx = -1;
  var _dropIdx = -1;

  /* ================== 初始化 ================== */
  function init() {
    _track   = document.getElementById('modlineTrack');
    _countEl = document.getElementById('modlineCount');
    _btnSend = document.getElementById('btnSend');

    // 订阅 store 变更 → 重新渲染
    FPStore.subscribe(_onStoreChange);

    // 添加按钮 → 打开弹窗
    var btnAdd = document.getElementById('btnAddMod');
    if (btnAdd) {
      btnAdd.addEventListener('click', function () {
        if (_isSending) {
        alert('请等待当前修改处理完成');
        return;
      }
      FPModal.open();
      });
    }

    // 发送按钮
    if (_btnSend) {
      _btnSend.addEventListener('click', _handleSend);
    }

    // 事件委托：删除 + 标签点击
    if (_track) {
      _track.addEventListener('click', _onTrackClick);
    }

    // 监听服务端返回的修改确认
    _initServerListeners();

    console.log('[FPModLine] 已初始化');
  }

  /* ================== Store 变更回调 ================== */
  function _onStoreChange() {
    render();
    _updateSendButton();
    _updateCounter();
  }

  /* ================== 渲染 ================== */
  function render() {
    if (!_track) return;
    var mods = FPStore.getAll();

    // 移除旧标签（保留 .btn-add 和 .seq-prompt）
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

    _updateCounter();
    _updateSendButton();
  }

  /* ================== 计数器更新 ================== */
  function _updateCounter() {
    if (!_countEl) return;
    var mods = FPStore.getAll();
    var total = mods.length;
    if (total === 0) {
      _countEl.textContent = '0 个修改';
      return;
    }

    // 分段计数
    var pending = 0, processing = 0, sent = 0, applied = 0;
    for (var i = 0; i < mods.length; i++) {
      var s = mods[i].status;
      if (s === FPStore.STATUS.PENDING)    pending++;
      if (s === FPStore.STATUS.PROCESSING) processing++;
      if (s === FPStore.STATUS.SENT)       sent++;
      if (s === FPStore.STATUS.APPLIED)    applied++;
    }

    var parts = [];
    if (pending > 0)    parts.push(pending + ' 待发送');
    if (processing > 0) parts.push(processing + ' 处理中');
    if (sent > 0)       parts.push(sent + ' 已发送');
    if (applied > 0)    parts.push(applied + ' 已应用');

    _countEl.textContent = parts.length > 0 ? parts.join(' / ') : total + ' 个修改';
  }

  /* ================== 发送按钮状态 ================== */
  function _updateSendButton() {
    if (!_btnSend) return;
    var pendingMods = FPStore.getModsByStatus(FPStore.STATUS.PENDING);

    if (_isSending) {
      _btnSend.disabled = true;
      _btnSend.classList.add('btn-send--sending');
      _btnSend.innerHTML = '<span class="btn-send-spinner"></span>处理中...';
      return;
    }

    _btnSend.classList.remove('btn-send--sending');
    _btnSend.innerHTML = '发送修改';

    if (pendingMods.length === 0) {
      _btnSend.disabled = true;
      _btnSend.classList.add('btn-send--disabled');
    } else {
      _btnSend.disabled = false;
      _btnSend.classList.remove('btn-send--disabled');
    }
  }

  /* ================== 发送逻辑 ================== */
  function _handleSend() {
    if (_isSending) return;
    var pendingMods = FPStore.getModsByStatus(FPStore.STATUS.PENDING);
    if (pendingMods.length === 0) return;

    var modeEl = document.querySelector('input[name="sendMode"]:checked');
    var mode = modeEl ? modeEl.value : 'sequential';

    if (mode === 'parallel') {
      _sendBatch(pendingMods);
    } else {
      _sendSequential(pendingMods);
    }
  }

  /* ---- 全部发送 ---- */
  function _sendBatch(mods) {
    _isSending = true;
    _updateSendButton();

    // 所有 pending → sent
    var ids = [];
    for (var i = 0; i < mods.length; i++) {
      FPStore.updateMod(mods[i].id, { status: FPStore.STATUS.SENT });
      ids.push(mods[i].id);
    }

    // 通过 WebSocket 发送到 Server
    var sent = FPWS.send('batch_modifications', {
      modifications: mods.map(function (m) {
        return { id: m.id, label: m.label, detail: m.detail, bindSelector: m.bindSelector };
      })
    });

    // 如果未连接，3 秒后自动 applied（本地模拟）
    if (!sent) {
      console.log('[FPModLine] WS 未连接，本地模拟 applied');
      setTimeout(function () {
        _applyBatchResult(ids);
      }, 3000);
    }

    console.log('[FPModLine] 全部发送:', ids.length, '个');
  }

  function _applyBatchResult(ids) {
    for (var i = 0; i < ids.length; i++) {
      var mod = FPStore.getById(ids[i]);
      if (mod && mod.status === FPStore.STATUS.SENT) {
        FPStore.updateMod(ids[i], { status: FPStore.STATUS.APPLIED });
      }
    }
    _isSending = false;
    _showSendSuccess();
    _updateSendButton();
    console.log('[FPModLine] 全部已应用');
  }

  /* ---- 顺序发送 ---- */
  function _sendSequential(mods) {
    _sequentialQueue = mods.map(function (m) { return m.id; });
    _isSending = true;
    _sendNextInQueue();
  }

  function _sendNextInQueue() {
    if (_sequentialQueue.length === 0) {
      _isSending = false;
      _removeSeqPrompt();
      _showSendSuccess();
      _updateSendButton();
      console.log('[FPModLine] 顺序发送全部完成');
      return;
    }

    var nextId = _sequentialQueue[0];
    var mod = FPStore.getById(nextId);
    if (!mod) {
      // 已被删除，跳过
      _sequentialQueue.shift();
      _sendNextInQueue();
      return;
    }

    // pending → processing
    FPStore.updateMod(nextId, { status: FPStore.STATUS.PROCESSING });
    _updateSendButton();

    // 发送到 Server
    var totalPending = _sequentialQueue.length;
    var sent = FPWS.send('sequential_modification', {
      modification: { id: mod.id, label: mod.label, detail: mod.detail, bindSelector: mod.bindSelector },
      currentIndex: 0,
      hasMore: totalPending > 1
    });

    // 如果未连接，1.5 秒后本地模拟
    if (!sent) {
      console.log('[FPModLine] WS 未连接，本地模拟单条 applied');
      setTimeout(function () {
        _handleSingleApplied(nextId);
      }, 1500);
    }

    console.log('[FPModLine] 顺序发送:', mod.label);
  }

  function _handleSingleApplied(id) {
    var mod = FPStore.getById(id);
    if (!mod) return;

    // processing → applied
    FPStore.updateMod(id, { status: FPStore.STATUS.APPLIED });

    // 从队列移除
    _sequentialQueue.shift();

    // 如果还有待处理的，显示提示条
    if (_sequentialQueue.length > 0) {
      var total = FPStore.getAll().length;
      var appliedCount = FPStore.getModsByStatus(FPStore.STATUS.APPLIED).length;
      _showSeqPrompt(appliedCount, total);
    } else {
      _isSending = false;
      _showSendSuccess();
      _updateSendButton();
    }
  }

  /* ================== 顺序提示条 ================== */
  function _showSeqPrompt(doneNum, total) {
    _removeSeqPrompt();

    var bar = document.createElement('div');
    bar.className = 'seq-prompt';
    bar.innerHTML = '<span class="seq-prompt-text">第 ' + doneNum + ' 步已完成，发送下一步？</span>'
      + '<button class="seq-prompt-btn seq-prompt-btn--continue">继续</button>'
      + '<button class="seq-prompt-btn seq-prompt-btn--skip">全部跳过</button>';

    // 继续
    bar.querySelector('.seq-prompt-btn--continue').addEventListener('click', function () {
      _removeSeqPrompt();
      _sendNextInQueue();
    });

    // 全部跳过
    bar.querySelector('.seq-prompt-btn--skip').addEventListener('click', function () {
      _sequentialQueue = [];
      _isSending = false;
      _removeSeqPrompt();
      _updateSendButton();
      console.log('[FPModLine] 用户跳过剩余修改');
    });

    _track.parentNode.insertBefore(bar, _track.nextSibling);

    // 淡入
    requestAnimationFrame(function () { bar.classList.add('seq-prompt--visible'); });
  }

  function _removeSeqPrompt() {
    var old = document.querySelector('.seq-prompt');
    if (old) old.remove();
  }

  /* ================== 发送成功提示 ================== */
  function _showSendSuccess() {
    if (!_btnSend) return;
    _btnSend.classList.remove('btn-send--sending', 'btn-send--disabled');
    _btnSend.innerHTML = '已发送 ?';
    _btnSend.disabled = true;
    _btnSend.classList.add('btn-send--success');
    setTimeout(function () {
      _btnSend.classList.remove('btn-send--success');
      _updateSendButton();
    }, 2000);
  }

  /* ================== 服务端响应监听 ================== */
  function _initServerListeners() {
    // 全部发送 → 批量确认
    FPWS.on('batch_applied', function (data) {
      var ids = data.ids || [];
      _applyBatchResult(ids);
    });

    // 顺序发送 → 单条确认
    FPWS.on('single_applied', function (data) {
      if (data.id) {
        _handleSingleApplied(data.id);
      }
    });
  }

  /* ================== 事件委托 ================== */
  function _onTrackClick(e) {
    // 删除按钮
    var removeBtn = e.target.closest('.modtag-remove');
    if (removeBtn) {
      var tag = removeBtn.closest('.modtag');
      if (tag) _handleDelete(tag.dataset.id);
      return;
    }

    // 标签卡片点击 → 打开内联编辑
    var modtag = e.target.closest('.modtag');
    if (modtag && !e.target.closest('.modtag-remove')) {
      FPInlineEdit.open(modtag.dataset.id, modtag);
    }
  }

  /* ================== 删除确认 ================== */
  function _handleDelete(id) {
    var mod = FPStore.getById(id);
    if (!mod) return;

    // pending / processing / sent / reverted → 直接删除
    if (mod.status !== FPStore.STATUS.APPLIED) {
      FPStore.removeMod(id);
      return;
    }

    // applied 状态 → 确认
    var mods = FPStore.getAll();
    var idx = -1;
    for (var i = 0; i < mods.length; i++) {
      if (mods[i].id === id) { idx = i; break; }
    }
    var stepNum = idx + 1;
    var msg = '第 ' + stepNum + ' 步「' + mod.label + '」已应用，删除将回退此修改。确定？';

    if (window.confirm(msg)) {
      FPStore.removeMod(id);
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
      e.dataTransfer.setData('text/plain', tag.dataset.id);
    });

    _track.addEventListener('dragover', function (e) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';

      var target = e.target.closest('.modtag');
      if (!target || target.classList.contains('modtag--dragging')) return;

      var rect = target.getBoundingClientRect();
      var midX = rect.left + rect.width / 2;
      var idx = _tagIndex(target);
      _dropIdx = (e.clientX < midX) ? idx : idx + 1;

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
        var adjustedTo = (_dropIdx > _dragIdx) ? _dropIdx - 1 : _dropIdx;
        FPStore.reorderMods(_dragIdx, adjustedTo);
      }
      _dragIdx = -1;
      _dropIdx = -1;
    });

    _track.addEventListener('dragend', function () {
      _clearDropIndicators();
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

  /* ================== 导出 ================== */
  return {
    init: function () {
      init();
      initDrag();
    },
    render: render
  };
})();