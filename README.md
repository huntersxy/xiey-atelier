# xiey — Personal Site Monorepo

React + Hono + Bun 强约束个人网站骨架，面向多板块内容的渐进式扩展。

## 技术栈与强约束

- **运行时与工作区**：Bun Workspaces（`apps/api`、`apps/web`、`packages/shared`）
- **后端**：Hono + `@hono/zod-validator` + 安全头 / CORS / Request ID / 结构化错误处理
- **前端**：React 19 + Vite + Tailwind CSS v4 + TanStack Router（文件系统强类型路由）+ Hono RPC（`hc<AppType>`）
- **类型安全**：超严格 `tsconfig.base.json`（`strict`、`noUncheckedIndexedAccess`、`exactOptionalPropertyTypes`、`verbatimModuleSyntax`、`erasableSyntaxOnly` 等全开）
- **静态分析与格式化**：ESLint 9 Flat Config（`strictTypeChecked` + `stylisticTypeChecked` + `--max-warnings 0`）+ Prettier
- **Git 门禁**：Husky + `lint-staged`（`pre-commit`）+ `commitlint`（Conventional Commits）+ GitHub Actions CI

## 常用命令

```bash
# 同时启动 API (3001) 与 Web (5173)
bun run dev

# 单独启动后端或前端
bun run dev:api
bun run dev:web

# 一键运行全量质量门禁（typecheck -> lint -> format:check -> test -> build）
bun run check

# 单独执行各项检查
bun run typecheck
bun run lint
bun run format
bun run test
bun run build
```

## 新增一个内容模块的约定

1. **契约层**（`packages/shared/src/schemas/`）：先定义 Zod Schema 与导出类型，作为前后端单一事实来源。
2. **后端路由**（`apps/api/src/routes/`）：编写 Hono 路由（使用 `zValidator` 校验入参），在 `apps/api/src/app.ts` 通过链式 `.route()` 挂载以保留 `AppType` 类型推断，并补充 `apps/api/tests/` 测试。
3. **前端页面**（`apps/web/src/routes/`）：新增路由文件（TanStack Router 自动生成强类型路由树），通过 `apiClient` 调用后端接口并使用共享 Schema 校验数据。
