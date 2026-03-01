# Lucy OpenClaw Plugin 开发指南

本文档记录了插件开发过程中遇到的问题及解决方案，作为后续开发的参考。

## 目录
- [项目结构](#项目结构)
- [配置文件](#配置文件)
- [插件注册](#插件注册)
- [常见错误](#常见错误)

---

## 项目结构

正确的项目结构：

```
lucy-hook/
├── dist/                    # 编译后的代码
│   ├── index.js            # 插件入口
│   ├── hooks/              # Hook 实现
│   ├── client/             # Lucy 客户端
│   └── types/              # 类型定义
├── src/
│   ├── index.ts            # 插件入口（源）
│   ├── hooks/              # Hook 实现
│   ├── client/             # Lucy 客户端
│   ├── feishu/             # 飞书客户端
│   └── types/              # 类型定义
├── node_modules/           # 依赖
├── package.json            # 项目配置
├── tsconfig.json           # TypeScript 配置
└── openclaw.plugin.json    # OpenClaw 插件元数据
```

**注意**：不需要的文件（可删除）：
- `configs/` - 开发配置
- `tests/` - 测试文件
- `AGENTS.md` - 开发文档
- `README.md` - 开发文档
- `vitest.config.ts` - 测试配置
- `.gitignore` - 版本控制配置
- `package-lock.json` - 锁定文件

---

## 配置文件

### 1. package.json

必须包含 `openclaw` 依赖和正确的扩展配置：

```json
{
  "name": "lucy-hook",
  "version": "0.1.0",
  "description": "Lucy SuperBrain integration for OpenClaw",
  "main": "dist/index.js",
  "type": "module",
  "dependencies": {
    "axios": "^1.6.0",
    "openclaw": "^2026.2.26",
    "zod": "^3.22.0"
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "typescript": "^5.0.0"
  },
  "openclaw": {
    "extensions": [
      "./dist/index.js"
    ]
  }
}
```

**关键点**：
- `name` 必须与插件 ID 一致（这里是 `lucy-hook`）
- 必须添加 `openclaw` 依赖（用于 TypeScript 类型）
- `openclaw.extensions` 是数组格式，指向编译后的入口文件

### 2. openclaw.plugin.json

插件元数据文件：

```json
{
  "id": "lucy-hook",
  "name": "Lucy Hook",
  "description": "Lucy SuperBrain integration for OpenClaw",
  "configSchema": {
    "type": "object",
    "additionalProperties": false,
    "properties": {
      "gatewayUrl": {
        "type": "string",
        "default": "http://localhost:8000"
      },
      "agentId": {
        "type": "string",
        "default": "openclaw_agent"
      },
      "strictMode": {
        "type": "boolean",
        "default": true
      },
      "timeout": {
        "type": "number",
        "default": 30000
      }
    }
  }
}
```

### 3. 插件入口 (src/index.ts)

必须实现 `register(api)` 函数来注册 Hook：

```typescript
// 导入各个 Hook
import onMessageReceivedHook from './hooks/onMessageReceived.js';
import beforeAgentRunHook from './hooks/beforeAgentRun.js';
import onToolCallHook from './hooks/onToolCall.js';
import beforeMessageSendHook from './hooks/beforeMessageSend.js';

import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';

// 插件定义
const plugin = {
  id: 'lucy-hook',
  name: 'Lucy Hook',
  description: 'Lucy SuperBrain integration for OpenClaw',
  configSchema: {
    type: 'object',
    additionalProperties: false,
    properties: {
      gatewayUrl: { type: 'string', default: 'http://localhost:8000' },
      agentId: { type: 'string', default: 'openclaw_agent' },
      strictMode: { type: 'boolean', default: true },
      timeout: { type: 'number', default: 30000 },
    },
  },
  register(api: OpenClawPluginApi) {
    // 注册各个 Hook
    api.registerHook(
      'onMessageReceived',
      onMessageReceivedHook.hooks.onMessageReceived,
      { name: 'lucy-hook.onMessageReceived', description: 'Lucy message preprocessing' }
    );
    api.registerHook(
      'beforeAgentRun',
      beforeAgentRunHook.hooks.beforeAgentRun,
      { name: 'lucy-hook.beforeAgentRun', description: 'Lucy pre-execution' }
    );
    api.registerHook(
      'onToolCall',
      onToolCallHook.hooks.onToolCall,
      { name: 'lucy-hook.onToolCall', description: 'Lucy tool interception' }
    );
    api.registerHook(
      'beforeMessageSend',
      beforeMessageSendHook.hooks.beforeMessageSend,
      { name: 'lucy-hook.beforeMessageSend', description: 'Lucy response review' }
    );
  },
};

export default plugin;
```

---

## OpenClaw 配置

### 安装插件

使用 `openclaw plugins install` 命令安装：

```bash
# 方式一：链接开发版本（推荐开发时使用）
openclaw plugins install -l /path/to/lucy-hook

# 方式二：复制安装
openclaw plugins install /path/to/lucy-hook
```

### 配置文件 (openclaw.json)

安装后需要在 `openclaw.json` 中添加：

```json
{
  "plugins": {
    "allow": [
      "feishu",
      "lucy-hook"
    ],
    "entries": {
      "feishu": {
        "enabled": true
      },
      "lucy-hook": {
        "enabled": true,
        "config": {
          "gatewayUrl": "http://localhost:8000",
          "agentId": "openclaw_agent",
          "strictMode": true,
          "timeout": 30000
        }
      }
    }
  }
}
```

---

## 常见错误

### 1. plugin not found

**错误**：
```
plugins.entries.lucy-hook: plugin not found: lucy-hook
```

**原因**：缺少 `openclaw.plugin.json` 文件

**解决**：创建 `openclaw.plugin.json` 文件

### 2. plugin id mismatch

**错误**：
```
plugin id mismatch (manifest uses "lucy-hook", entry hints "lucy-openclaw-plugin")
```

**原因**：`package.json` 中的 `name` 与插件 ID 不一致

**解决**：将 `package.json` 的 `name` 改为与插件 ID 一致

### 3. Invalid input (source)

**错误**：
```
plugins.installs.lucy-hook.source: Invalid input
```

**原因**：`source` 字段值不正确

**解决**：使用 `path` 而不是 `local`

### 4. TypeScript 类型错误

**错误**：
```
Parameter 'api' implicitly has an 'any' type
```

**解决**：安装 `openclaw` 依赖并导入类型：
```bash
npm install openclaw --save
```

在代码中导入：
```typescript
import type { OpenClawPluginApi } from 'openclaw/plugin-sdk';
```

### 5. 插件状态显示 error

**原因**：插件未正确实现 `register` 函数

**解决**：确保 `src/index.ts` 导出一个包含 `register` 函数的对象

---

## 开发流程

1. **初始化项目**
   ```bash
   mkdir lucy-hook
   cd lucy-hook
   npm init -y
   npm install typescript@^5.0.0 axios@^1.6.0 zod@^3.22.0 openclaw@latest
   ```

2. **创建配置文件**
   - `package.json` - 包含 `openclaw.extensions`
   - `openclaw.plugin.json` - 插件元数据
   - `tsconfig.json` - TypeScript 配置

3. **实现插件代码**
   - 创建 `src/index.ts` 实现 `register` 函数
   - 实现各个 Hook

4. **编译**
   ```bash
   npm run build
   ```

5. **安装**
   ```bash
   openclaw plugins install -l ./path/to/lucy-hook
   ```

6. **配置**
   - 在 `openclaw.json` 中添加插件配置

7. **重启**
   ```bash
   openclaw gateway restart
   ```

---

## 相关文档

- [OpenClaw 插件文档](https://docs.openclaw.ai/tools/plugin)
- [OpenClaw Hooks 文档](https://docs.openclaw.ai/automation/hooks)
