/* ============================================
   状态管理 — modifications 数组、CRUD、快照栈
   ============================================ */
window.FPStore = (function () {
  var _mods = [];
  var _snapshots = [];
  var _listeners = [];

  /* ---- 状态枚举 ---- */
  var STATUS = {
    PENDING:    'pending',
    PROCESSING: 'processing',
    SENT:       'sent',
    APPLIED:    'applied',
    REVERTED:   'reverted'
  };

  /* ---- 工具函数 ---- */
  function _genId() {
    return 'mod_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
  }

  function _notify() {
    for (var i = 0; i < _listeners.length; i++) {
      try { _listeners[i](_mods); } catch (e) { console.error(e); }
    }
  }

  function _reindex() {
    for (var i = 0; i < _mods.length; i++) {
      _mods[i].order = i;
    }
  }

  /* ---- 公开 API ---- */
  return {
    STATUS: STATUS,

    /** 获取所有修改标签（按 order 排序） */
    getAll: function () {
      return _mods.slice().sort(function (a, b) { return a.order - b.order; });
    },

    /** 根据 id 获取 */
    getById: function (id) {
      for (var i = 0; i < _mods.length; i++) {
        if (_mods[i].id === id) return _mods[i];
      }
      return null;
    },

    /** 按状态过滤 */
    getModsByStatus: function (status) {
      return _mods.filter(function (m) { return m.status === status; });
    },

    /** 添加修改标签 */
    addMod: function (data) {
      var item = {
        id:           _genId(),
        label:        data.label || '新修改',
        detail:       data.detail || '',
        bindSelector: data.bindSelector || '',
        status:       data.status || STATUS.PENDING,
        order:        _mods.length
      };
      _mods.push(item);
      _notify();
      return item;
    },

    /** 更新修改标签 */
    updateMod: function (id, changes) {
      for (var i = 0; i < _mods.length; i++) {
        if (_mods[i].id === id) {
          Object.assign(_mods[i], changes);
          _notify();
          return _mods[i];
        }
      }
      return null;
    },

    /** 删除修改标签 */
    removeMod: function (id) {
      for (var i = 0; i < _mods.length; i++) {
        if (_mods[i].id === id) {
          _mods.splice(i, 1);
          _reindex();
          _notify();
          return true;
        }
      }
      return false;
    },

    /** 重排：把 fromIdx 位置的标签移到 toIdx 位置 */
    reorderMods: function (fromIdx, toIdx) {
      if (fromIdx === toIdx) return;
      if (fromIdx < 0 || fromIdx >= _mods.length) return;
      if (toIdx < 0 || toIdx >= _mods.length) return;
      var sorted = this.getAll();
      var item = sorted.splice(fromIdx, 1)[0];
      sorted.splice(toIdx, 0, item);
      _mods = sorted;
      _reindex();
      _notify();
    },

    /* ---- 快照 ---- */
    pushSnapshot: function (snap) {
      _snapshots.push(Object.assign({ timestamp: Date.now() }, snap));
    },
    popSnapshot: function () { return _snapshots.pop() || null; },
    getSnapshots: function () { return _snapshots.slice(); },

    /* ---- 订阅 ---- */
    subscribe: function (fn) {
      _listeners.push(fn);
      return function () {
        _listeners = _listeners.filter(function (l) { return l !== fn; });
      };
    },

    /* ---- 调试 ---- */
    clear: function () {
      _mods = [];
      _snapshots = [];
      _notify();
    }
  };
})();
