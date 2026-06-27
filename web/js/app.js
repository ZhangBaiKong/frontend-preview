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
    FPModLine.init();

    // 监听服务端推送的预览代码
    FPWS.on('preview_code', function (data) {
      FPPreview.render(data);
      FPPanel.setCodeContent(data);
      FPStore.pushSnapshot(data);
    });

    // 监听标签状态更新
    FPWS.on('edit_status', function (data) {
      FPStore.update(data.id, { status: data.status });
    });

    console.log('[App] 所有模块已初始化');
  }

  // DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
