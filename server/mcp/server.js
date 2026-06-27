/* ============================================
   MCP Server — JSON-RPC 2.0 协议实现
   支持 HTTP POST（Express 路由）和 stdio 传输
   ============================================ */

const { toolDefinitions, createToolHandler } = require('./tools');

class MCPServer {
  /**
   * @param {object} sharedState  共享状态对象
   * @param {function} sharedState.broadcast       WS 广播
   * @param {function} sharedState.getUserEdits    获取用户编辑
   * @param {function} sharedState.registerScreenshotCallback
   * @param {function} sharedState.unregisterScreenshotCallback
   */
  constructor(sharedState) {
    this.sharedState = sharedState;
    this.handleToolCall = createToolHandler(sharedState);
    this._initialized = false;
  }

  /* ================== HTTP POST 传输 ================== */

  /**
   * 注册 Express 路由（/mcp 入口）
   */
  registerRoutes(app) {
    app.post('/mcp', async (req, res) => {
      try {
        const response = await this._handleRequest(req.body);
        res.json(response);
      } catch (err) {
        res.json(this._errorResponse(req.body && req.body.id, -32603, err.message));
      }
    });
  }

  /* ================== stdio 传输 ================== */

  /**
   * 启动 stdio 模式（供 Codex / Claude Desktop 连接）
   * 从 stdin 读取 JSON-RPC 2.0 请求，写响应到 stdout
   */
  startStdio() {
    let buffer = '';

    process.stdin.setEncoding('utf8');
    process.stdin.on('data', async (chunk) => {
      buffer += chunk;

      // MCP stdio 使用换行分隔的 JSON-RPC 消息
      const lines = buffer.split('\n');
      buffer = lines.pop(); // 保留不完整的最后一行

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        try {
          const request = JSON.parse(trimmed);
          const response = await this._handleRequest(request);
          // stdio 响应：JSON + 换行
          process.stdout.write(JSON.stringify(response) + '\n');
        } catch (err) {
          const errResp = this._errorResponse(null, -32700, 'Parse error: ' + err.message);
          process.stdout.write(JSON.stringify(errResp) + '\n');
        }
      }
    });

    process.stdin.on('end', () => {
      process.exit(0);
    });

    console.error('[MCP] stdio 模式已启动，等待客户端连接...');
  }

  /* ================== 核心协议处理 ================== */

  async _handleRequest(request) {
    const { method, params, id, jsonrpc } = request;

    // JSON-RPC 2.0 校验
    if (jsonrpc !== '2.0') {
      return this._errorResponse(id, -32600, 'Invalid Request: jsonrpc must be "2.0"');
    }

    switch (method) {
      case 'initialize':
        return this._handleInitialize(id, params);

      case 'notifications/initialized':
        // 客户端确认，无 id = notification，不回复
        this._initialized = true;
        return null;

      case 'tools/list':
        return this._handleToolsList(id);

      case 'tools/call':
        return await this._handleToolsCall(id, params);

      case 'ping':
        return this._successResponse(id, {});

      default:
        return this._errorResponse(id, -32601, 'Method not found: ' + method);
    }
  }

  /* ---- initialize ---- */
  _handleInitialize(id, params) {
    this._initialized = true;
    return this._successResponse(id, {
      protocolVersion: '2024-11-05',
      capabilities: {
        tools: { listChanged: false }
      },
      serverInfo: {
        name: 'frontend-preview',
        version: '0.1.0'
      }
    });
  }

  /* ---- tools/list ---- */
  _handleToolsList(id) {
    return this._successResponse(id, {
      tools: toolDefinitions
    });
  }

  /* ---- tools/call ---- */
  async _handleToolsCall(id, params) {
    const { name, arguments: args } = params || {};

    if (!name) {
      return this._errorResponse(id, -32602, 'Missing tool name');
    }

    try {
      const result = await this.handleToolCall(name, args || {});
      return this._successResponse(id, {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
      });
    } catch (err) {
      return this._successResponse(id, {
        content: [{ type: 'text', text: JSON.stringify({ error: err.message }) }],
        isError: true
      });
    }
  }

  /* ================== JSON-RPC 响应构建 ================== */

  _successResponse(id, result) {
    return { jsonrpc: '2.0', id, result };
  }

  _errorResponse(id, code, message) {
    return {
      jsonrpc: '2.0',
      id,
      error: { code, message }
    };
  }
}

module.exports = MCPServer;