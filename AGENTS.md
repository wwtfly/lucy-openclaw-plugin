# AGENTS.md - Development Guidelines for lucy-openclaw-plugin

This file provides development guidelines for AI agents working in this repository.

## Project Overview

Lucy OpenClaw Plugin integrates SuperBrain (Lucy) with OpenClaw, providing cognitive intelligence through 4 hook points:
- `onMessageReceived` - Message preprocessing
- `beforeAgentRun` - Pre-execution security and deep thinking
- `onToolCall` - Tool interception and approval workflows
- `beforeMessageSend` - Response审查

---

## Commands

### Build & Run

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Development mode (watch)
npm run dev

# Lint code
npm run lint

# Format code
npm run format
```

### Testing

```bash
# Run all tests (vitest)
npm test

# Run single test file
npx vitest run src/client/lucy-client.test.ts

# Run tests matching pattern
npx vitest run --grep "LucyClient"

# Run tests in watch mode
npx vitest
```

---

## Code Style Guidelines

### TypeScript Configuration

- **Target**: ES2022
- **Module**: ESNext (ESM)
- **Strict mode**: Enabled
- **Module resolution**: bundler
- Always use explicit `.js` extension in imports (required for ESM)

### Imports

```typescript
// ✅ Correct - with .js extension for ESM
import type { LucyConfig, HookContext } from '../types/index.js';
import { getLucyClient } from '../client/lucy-client.js';

// ❌ Wrong - missing .js extension
import { getLucyClient } from '../client/lucy-client';
```

### Type Definitions

- Use `interface` for public API types
- Use `type` for unions, intersections, and primitives
- Prefix type-only imports with `type` keyword

```typescript
// ✅ Interface for objects
export interface LucyConfig {
  gatewayUrl: string;
  agentId: string;
  strictMode: boolean;
}

// ✅ Type for unions
export type HookFunction = (ctx: HookContext, next: () => Promise<void>) => Promise<void>;
```

### Naming Conventions

| Element | Convention | Example |
|---------|------------|---------|
| Interfaces/Types | PascalCase | `LucyConfig`, `HookContext` |
| Functions | camelCase | `getLucyClient`, `formatError` |
| Variables | camelCase | `clientInstance`, `auditResult` |
| Constants | UPPER_SNAKE_CASE | `HIGH_RISK_ACTIONS` |
| Files | kebab-case | `lucy-client.ts`, `on-message-received.ts` |
| Hook modules | camelCase | `onMessageReceived.ts` |

### Error Handling

- Always handle errors with try-catch
- In strict mode: throw errors or return rejection decisions
- In non-strict mode: provide graceful fallbacks

```typescript
async think(request: ThinkRequest): Promise<CognitiveContext> {
  try {
    const response = await this.client.get('/think', { params: request });
    return response.data;
  } catch (error) {
    if (this.config.strictMode) {
      throw new Error(this.formatError('think', error));
    }
    return this.defaultContext();
  }
}
```

### Class Patterns

- Use private fields with `#` prefix for true encapsulation
- Use `readonly` for immutable properties
- Initialize client in constructor

```typescript
export class LucyClient {
  private readonly client: AxiosInstance;
  private readonly config: LucyConfig;

  constructor(config: LucyConfig) {
    this.config = config;
    this.client = axios.create({
      baseURL: config.gatewayUrl,
      timeout: config.timeout,
    });
  }
}
```

### Hook Structure

Follow this pattern for hook modules:

```typescript
import type { HookContext, HookFunction } from '../types/index.js';
import { getLucyClient } from '../client/lucy-client.js';

// Constants at module level
const HIGH_RISK_ACTIONS = ['bash', 'delete', 'exec'];

export default {
  name: 'lucy-hook-name',
  hooks: {
    async hookName(ctx: HookContext, next: () => Promise<void>) {
      // Implementation
      await next();
    },
  },
};
```

### Module Exports

- Use default export for hook modules
- Use named exports for types and utilities

```typescript
// Hook module - default export
export default { name: 'lucy-hook', hooks: { ... } };

// Types - named exports
export interface LucyConfig { ... }
export type HookFunction = ...;

// Client - named exports with singleton getter
export class LucyClient { ... }
export function getLucyClient(config?: Partial<LucyConfig>): LucyClient { ... }
```

---

## Architecture

### File Organization

```
src/
├── index.ts              # Plugin entry point (default export array)
├── types/index.ts        # TypeScript interfaces and types
├── client/
│   └── lucy-client.ts    # Lucy Gateway HTTP client
└── hooks/
    ├── index.ts          # Re-export all hooks
    ├── onMessageReceived.ts
    ├── beforeAgentRun.ts
    ├── onToolCall.ts
    └── beforeMessageSend.ts
```

### Configuration

Environment variables (with defaults):
- `LUCY_GATEWAY_URL` - Gateway URL (default: `http://localhost:8000`)
- `AGENT_ID` - Agent identifier (default: `openclaw_agent`)
- `LUCY_STRICT_MODE` - Strict error handling (default: `true`)
- `LUCY_TIMEOUT` - Request timeout in ms (default: `30000`)

---

## Testing Guidelines

- Place tests alongside source files or in `tests/` directory
- Use vitest as the test runner
- Follow naming: `*.test.ts` or `*.spec.ts`

Example test structure:
```typescript
import { describe, it, expect, vi } from 'vitest';
import { LucyClient } from '../src/client/lucy-client.js';

describe('LucyClient', () => {
  it('should create client with config', () => {
    const client = new LucyClient({ gatewayUrl: 'http://localhost:8000', agentId: 'test', strictMode: false, timeout: 5000 });
    expect(client).toBeDefined();
  });
});
```

---

## Prohibited Patterns

| Anti-Pattern | Rule |
|--------------|------|
| Type suppression | Never use `as any`, `@ts-ignore`, `@ts-expect-error` |
| Empty catch | Never use empty catch blocks `catch(e) {}` |
| Wrong imports | Never omit `.js` extension in ESM imports |
| Implicit any | Never allow implicit `any` - use `unknown` or proper types |

---

## External Dependencies

- **axios** (^1.6.0) - HTTP client for Lucy Gateway
- **zod** (^3.22.0) - Schema validation
- **typescript** (^5.0.0) - TypeScript compiler
- **tsx** (^4.0.0) - TypeScript executor for dev

---

## Related Documentation

- [OpenClaw Hooks](https://docs.openclaw.ai/gateway/hooks)
- [OpenClaw Plugin Development](https://docs.openclaw.ai/plugins)
- [SuperBrain Gateway](../SuperBrain/)
