/* ============================================
   状态管理 — modifications 数组、CRUD、快照栈
   ============================================ */
window.FPStore = (function () {
  let _mods = [];          // 当前修改标签列表
  let _snapshots = [];     // 代码快照栈（回退用）
  let _listeners = [];     // 状态变更监听器

  function _notify() {
    _listeners.forEach(function (fn) { fn(_mods); });
  }

  return {
    /** 获取所有修改标签 */
    getAll: function () { return _mods.slice(); },

    /** 根据 id 获取单个标签 */
    getById: function (id) {
      return _mods.find(function (m) { return m.id === id; }) || null;
    },

    /** 添加修改标签 */
    add: function (mod) {
      var item = Object.assign({
        id: 'mod_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        title: '',
        description: '',
        type: 'edit',        // edit | add | delete | style
        target: '',          // CSS 选择器或元素描述
        status: 'pending',   // pending | sending | done | error
        createdAt: Date.now()
      }, mod);
      _mods.push(item);
      _notify();
      return item;
    },

    /** 更新修改标签 */
    update: function (id, changes) {
      var idx = _mods.findIndex(function (m) { return m.id === id; });
      if (idx === -1) return null;
      Object.assign(_mods[idx], changes);
      _notify();
      return _mods[idx];
    },

    /** 删除修改标签 */
    remove: function (id) {
      var idx = _mods.findIndex(function (m) { return m.id === id; });
      if (idx === -1) return false;
      _mods.splice(idx, 1);
      _notify();
      return true;
    },

    /** 重排标签顺序 */
    reorder: function (fromIdx, toIdx) {
      if (fromIdx < 0 || fromIdx >= _mods.length) return;
      if (toIdx < 0 || toIdx >= _mods.length) return;
      var item = _mods.splice(fromIdx, 1)[0];
      _mods.splice(toIdx, 0, item);
      _notify();
    },

    /** 保存代码快照 */
    pushSnapshot: function (snapshot) {
      _snapshots.push(Object.assign({ timestamp: Date.now() }, snapshot));
    },

    /** 弹出最近快照 */
    popSnapshot: function () {
      return _snapshots.pop() || null;
    },

    /** 获取快照栈（只读） */
    getSnapshots: function () { return _snapshots.slice(); },

    /** 监听状态变更 */
    subscribe: function (fn) {
      _listeners.push(fn);
      return function () {
        _listeners = _listeners.filter(function (l) { return l !== fn; });
      };
    },

    /** 清空所有状态（调试用） */
    clear: function () {
      _mods = [];
      _snapshots = [];
      _notify();
    }
  };
})();
