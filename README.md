# xiey-atelier — Personal Site Monorepo

React + Hono + Bun + SQLite 强约束个人创作工坊（`xiey` 捏他命名），首页集成 **文章、画廊、项目集、友情链接** 四大核心板块与后台管理面板。

## 技术栈与强约束

- **运行时与工作区**：Bun Workspaces（`apps/api`、`apps/web`、`packages/shared`）
- **后端**：Hono + `@hono/zod-validator` + 安全头 / CORS / Request ID / 结构化错误处理
  - `GET /api/v1/health`：健康检查
  - `GET /api/v1/home`：首页四大板块聚合接口
  - `GET /api/v1/articles` & `GET /api/v1/articles/:slug`：文章列表（支持 `?tag=`）与正文详情
  - `GET /api/v1/gallery`：画廊作品（支持 `?category=`）
  - `GET /api/v1/projects`：项目集（支持 `?status=`）
  - `GET /api/v1/friends`：友情链接
- **前端**：React 19 + Vite + Tailwind CSS v4 + TanStack Router + Hono RPC（`hc<AppType>`）
  - 首页统一锚点导航（`#articles`、`#gallery`、`#projects`、`#friends`）
  - 文章标签筛选 + 侧滑阅读抽屉（按需通过 Hono RPC 加载正文）
  - 画廊分类筛选 + 灯箱大图预览（支持键盘 `←` / `→` / `ESC`）
  - 项目集状态筛选与技术栈展示
  - 友情链接卡片网格与互换信息
- **类型安全与门禁**：超严格 `tsconfig.base.json`、ESLint 9 `strictTypeChecked`（零警告）、Prettier、Husky `pre-commit` + `commitlint`、GitHub Actions CI

## 常用命令

```bash
# 同时启动 API (3001) 与 Web (5173)
bun run dev

# 一键运行全量质量门禁（typecheck -> lint -> format:check -> test -> build）
bun run check

# 部署前端到腾讯云 EdgeOne Makers
bun run deploy:web
```

## 部署架构

- **前端**：腾讯云 EdgeOne Makers（项目 `xiey-atelier`，配置见 `edgeone.json` 与 `apps/web/.env.production`）
- **后端**：广州 2G 服务器（`atelier-api.xiey.work` -> `127.0.0.1:3011`，systemd 服务 `xiey-atelier-api` + SQLite 持久化）
- **自动更新**：推送到 `main` 分支后，`.github/workflows/deploy-api.yml` 自动构建并热更新广州后端服务
