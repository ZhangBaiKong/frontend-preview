/* ============================================
   内联编辑浮窗 — 点击标签弹出，编辑 label + detail
   ============================================ */
window.FPInlineEdit = (function () {
  var _popup = null;
  var _textareaLabel = null;
  var _textareaDetail = null;
  var _currentId = null;
  var _clickOutsideHandler = null;

  /* ================== 初始化 ================== */
  function init() {
    _createDOM();
    console.log('[FPInlineEdit] 已初始化');
  }

  /* ================== 创建 DOM ================== */
  function _createDOM() {
    _popup = document.createElement('div');
    _popup.className = 'inline-edit hidden';
    _popup.innerHTML = ''
      + '<div class="inline-edit-header">编辑修改</div>'
      + '<div class="inline-edit-body">'
      +   '<div class="form-group">'
      +     '<label class="form-label">修改描述</label>'
      +     '<textarea class="form-textarea" id="inlineLabel" rows="2"></textarea>'
      +   '</div>'
      +   '<div class="form-group">'
      +     '<label class="form-label">详细说明</label>'
      +     '<textarea class="form-textarea" id="inlineDetail" rows="2"></textarea>'
      +   '</div>'
      + '</div>'
      + '<div class="inline-edit-footer">'
      +   '<button class="btn" data-action="cancel">取消</button>'
      +   '<button class="btn btn-primary" data-action="save">保存</button>'
      + '</div>';

    document.body.appendChild(_popup);

    _textareaLabel = _popup.querySelector('#inlineLabel');
    _textareaDetail = _popup.querySelector('#inlineDetail');

    // 按钮委托
    _popup.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-action]');
      if (!btn) return;
      if (btn.dataset.action === 'cancel') {
        close();
      } else if (btn.dataset.action === 'save') {
        _handleSave();
      }
    });

    // 防止点击浮窗内部触发外部关闭
    _popup.addEventListener('mousedown', function (e) {
      e.stopPropagation();
    });
  }

  /* ================== 打开 / 关闭 ================== */
  function open(modId, anchorEl) {
    var mod = FPStore.getById(modId);
    if (!mod) return;

    _currentId = modId;
    _textareaLabel.value = mod.label || '';
    _textareaDetail.value = mod.detail || '';

    // 定位到标签上方
    _position(anchorEl);

    _popup.classList.remove('hidden');

    // 延迟绑定外部点击关闭（避免当前点击立即触发）
    setTimeout(function () {
      _clickOutsideHandler = function (e) {
        if (!_popup.contains(e.target)) {
          close();
        }
      };
      document.addEventListener('mousedown', _clickOutsideHandler);
    }, 50);

    _textareaLabel.focus();
  }

  function close() {
    _popup.classList.add('hidden');
    _currentId = null;
    if (_clickOutsideHandler) {
      document.removeEventListener('mousedown', _clickOutsideHandler);
      _clickOutsideHandler = null;
    }
  }

  function _position(anchorEl) {
    if (!anchorEl) return;
    var rect = anchorEl.getBoundingClientRect();
    var popupW = 300;
    var popupH = 260; // 估计高度

    // 默认显示在标签上方
    var left = rect.left + rect.width / 2 - popupW / 2;
    var top = rect.top - popupH - 12;

    // 如果上方空间不够，显示在下方
    if (top < 8) {
      top = rect.bottom + 12;
    }

    // 水平边界修正
    if (left < 8) left = 8;
    if (left + popupW > window.innerWidth - 8) {
      left = window.innerWidth - popupW - 8;
    }

    _popup.style.position = 'fixed';
    _popup.style.left = left + 'px';
    _popup.style.top = top + 'px';
    _popup.style.width = popupW + 'px';
    _popup.style.zIndex = '1001';
  }

  /* ================== 保存 ================== */
  function _handleSave() {
    if (!_currentId) return;

    var label = _textareaLabel.value.trim();
    if (!label) {
      _textareaLabel.classList.add('form-input--error');
      _textareaLabel.focus();
      setTimeout(function () { _textareaLabel.classList.remove('form-input--error'); }, 1500);
      return;
    }

    FPStore.updateMod(_currentId, {
      label: label,
      detail: _textareaDetail.value.trim()
    });

    close();
  }

  return {
    init: init,
    open: open,
    close: close
  };
})();
