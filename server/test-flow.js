/* ============================================
   端到端测试脚本 — 模拟完整 Agent 工作流
   用法: node server/test-flow.js
   ============================================ */

const http = require('http');

const HOST = 'localhost';
const PORT = 3000;

function mcpCall(method, params) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      jsonrpc: '2.0',
      id: Date.now(),
      method,
      params: params || {}
    });

    const req = http.request({
      hostname: HOST,
      port: PORT,
      path: '/mcp',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (parsed.error) {
            reject(new Error(parsed.error.message));
          } else {
            resolve(parsed.result);
          }
        } catch (e) {
          reject(e);
        }
      });
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

function toolCall(name, args) {
  return mcpCall('tools/call', { name, arguments: args || {} }).then(r => {
    const text = r.content && r.content[0] && r.content[0].text;
    return text ? JSON.parse(text) : r;
  });
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function main() {
  console.log('=== 前端预览 端到端测试 ===\n');

  // Step 1: Initialize MCP
  console.log('[1] 初始化 MCP 连接...');
  const init = await mcpCall('initialize', {});
  console.log('    Server:', init.serverInfo.name, 'v' + init.serverInfo.version);
  console.log('    Protocol:', init.protocolVersion);
  console.log('');

  // Step 2: Push initial code
  console.log('[2] 推送 Landing Page 代码...');
  const landingCode = {
    html: [
      '<nav style="padding:16px 24px;background:#1a1a2e;display:flex;align-items:center;justify-content:space-between;">',
      '  <span style="color:#4a6cf7;font-weight:700;font-size:18px;">MyApp</span>',
      '  <button class="btn-login" style="padding:8px 24px;background:#4a6cf7;color:white;border:none;border-radius:6px;cursor:pointer;font-size:14px;">登录</button>',
      '</nav>',
      '<main style="padding:48px 24px;max-width:800px;margin:0 auto;">',
      '  <h1 style="font-size:32px;color:#eaeaed;margin-bottom:16px;">构建下一代应用</h1>',
      '  <p style="color:#9494a0;font-size:16px;line-height:1.6;">前端预览让您实时查看 AI 生成的代码效果，通过修改线结构化反馈。</p>',
      '  <div class="card" style="margin-top:32px;padding:24px;background:#1e1e24;border-radius:12px;color:#9494a0;">',
      '    <h3 style="color:#eaeaed;margin-bottom:8px;">特性卡片</h3>',
      '    <p>实时预览 · 结构化反馈 · 闭环迭代</p>',
      '  </div>',
      '</main>'
    ].join('\n'),
    css: 'body{margin:0;background:#0f0f13;font-family:system-ui,sans-serif;}',
    js: ''
  };

  const preview1 = await toolCall('preview_code', landingCode);
  console.log('    Preview ID:', preview1.previewId);
  console.log('    ? 代码已推送到前端预览');
  console.log('');

  // Step 3: Wait for user
  console.log('[3] 等待用户查看预览 (2 秒)...');
  await sleep(2000);
  console.log('');

  // Step 4: Get user edits
  console.log('[4] 获取用户修改标签...');
  const edits = await toolCall('get_user_edits', {});
  const mods = edits.modifications || [];
  console.log('    修改数量:', mods.length);
  if (mods.length > 0) {
    mods.forEach((m, i) => {
      console.log('    [' + (i+1) + '] ' + m.label + ' (' + m.status + ')');
    });
  } else {
    console.log('    (暂无用户修改 — 这是正常的，用户可能还没操作)');
  }
  console.log('');

  // Step 5: Simulate AI processing
  console.log('[5] 模拟 AI 处理修改...');
  await sleep(500);

  // Step 6: Push updated code
  console.log('[6] 推送更新后的代码...');
  const updatedCode = {
    html: [
      '<nav style="padding:16px 24px;background:#1a1a2e;display:flex;align-items:center;justify-content:space-between;">',
      '  <span style="color:#4a6cf7;font-weight:700;font-size:18px;">MyApp</span>',
      '  <button class="btn-login" style="padding:8px 24px;background:#ef4444;color:white;border:none;border-radius:6px;cursor:pointer;font-size:14px;">登录</button>',
      '</nav>',
      '<main style="padding:48px 24px;max-width:800px;margin:0 auto;">',
      '  <h1 style="font-size:32px;color:#eaeaed;margin-bottom:16px;">构建下一代应用</h1>',
      '  <p style="color:#9494a0;font-size:16px;line-height:1.6;">前端预览让您实时查看 AI 生成的代码效果，通过修改线结构化反馈。</p>',
      '  <div class="card" style="margin-top:32px;padding:24px;background:#1e1e24;border-radius:12px;color:#9494a0;box-shadow:0 4px 12px rgba(0,0,0,0.3);">',
      '    <h3 style="color:#eaeaed;margin-bottom:8px;font-size:20px;">特性卡片</h3>',
      '    <p>实时预览 · 结构化反馈 · 闭环迭代</p>',
      '  </div>',
      '</main>'
    ].join('\n'),
    css: 'body{margin:0;background:#0f0f13;font-family:system-ui,sans-serif;}',
    js: ''
  };

  const preview2 = await toolCall('preview_code', updatedCode);
  console.log('    Preview ID:', preview2.previewId);
  console.log('    ? 更新后的代码已推送（登录按钮变红，卡片加阴影，标题加大）');
  console.log('');

  // Step 7: Get templates
  console.log('[7] 获取可用模板列表...');
  const templates = await toolCall('get_templates', {});
  (templates.templates || []).forEach(t => {
    console.log('    - [' + t.id + '] ' + t.name + ': ' + t.description);
  });
  console.log('');

  console.log('=== 测试完成 ===');
  console.log('请在浏览器中观察：');
  console.log('  1. 预览区是否显示了初始 Landing Page');
  console.log('  2. 2 秒后代码是否更新（登录按钮变红、卡片加阴影）');
  console.log('  3. 修改线中标签状态变化是否流畅');
}

main().catch(err => {
  console.error('测试失败:', err.message);
  process.exit(1);
});