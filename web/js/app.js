/* ============================================
   主入口 — 初始化所有模块
   ============================================ */
(function () {
  'use strict';

  function init() {
    console.log('[App] 前端预览 v0.1.0 启动');

    // 初始化各模块
    FPWS.connect();
    FPPreview.init();
    FPPanel.init();
    FPModal.init();
    FPInlineEdit.init();
    FPModLine.init();

    // 监听服务端推送的预览代码
    FPWS.on('preview_code', function (data) {
      FPPreview.render(data);
      FPPanel.setCodeContent(data);
      FPStore.pushSnapshot(data);
    });

    // 监听标签状态更新
    FPWS.on('edit_status', function (data) {
      FPStore.updateMod(data.id, { status: data.status });
    });

    // 当 store 变化时刷新预览区的绑定高亮
    FPStore.subscribe(function () {
      FPPreview.refreshHighlight();
    });

    // 加载示例标签
    _loadSampleMods();

    console.log('[App] 所有模块已初始化');
  }

  function _loadSampleMods() {
    FPStore.addMod({
      label:        '把登录按钮背景改为红色',
      bindSelector: '.btn-login',
      status:       FPStore.STATUS.PENDING
    });

    FPStore.addMod({
      label:        '所有标题字体改大',
      detail:       '从16px改为20px',
      status:       FPStore.STATUS.PENDING
    });

    FPStore.addMod({
      label:        '给卡片加阴影',
      bindSelector: '.card',
      detail:       '轻微投影',
      status:       FPStore.STATUS.APPLIED
    });
  }

  // DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
