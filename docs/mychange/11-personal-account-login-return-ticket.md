# 11 个人账号：返回客户端深链携带一次性登录票据

## 改了什么

- `packages/dsh-desktop-enterprise/deep-link.js`、`deep-link.d.ts`
  - `parseEnterpriseLoginDeepLink` 在必填 `server` 之外接受可选的一个 `identity_ticket`（43 位 `[A-Za-z0-9_-]`）；拒绝非法、重复及未知参数。规范化 URL 保留该参数，返回 `{ url, serverUrl, identityTicket? }`。
- `packages/dsh-desktop-enterprise/index.js`
  - `inspectedBase(base, identityTicket)` 在 `/api/enterprise.deep-link.inspect` 响应中透传 `identityTicket`（仅存在时）。
- `packages/dsh-desktop-enterprise/client.js`
  - `inspectDeepLink` 在已识别到同 base 且当前 `phase === 'authorizing'`、链接自带 `identityTicket` 时，直接 `POST /api/enterprise.login.manual` 并 `applyAccountState(result)` 完成登录，不再只停在确认/等待状态；无票据时保持原有确认/忽略分支。
- `test/enterprise-deep-link.test.ts`、`test/enterprise-contract.test.ts`、`test/enterprise-insecure-confirm-view.test.mjs`
  - 覆盖票据解析与拒绝矩阵、deep-link inspect 路由透传、`authorizing` 状态下自动兑换登录票。

## 为什么

Chrome 154 的 Private Network Access 策略会阻止公开 HTTP 平台页（`http://36.134.37.238:9007`）对 `127.0.0.1` 的 iframe/fetch 子资源请求，实测 DshLogin 隐藏的 callback iframe 无法到达本地 callback server；同时原 `client.js` 的 `inspectDeepLink` 在 `authorizing` 状态遇到同 base 链接会直接 return，不能消费成功页回传的票据，导致「返回客户端」后桌面端一直等待授权且不登录。平台端本次让返回深链带上 `identity_ticket`，桌面端复用已有的 `/api/enterprise.login.manual`（最终调用 broker `/v1/login/manual` → 现有 PKCE `identity_ticket` token 兑换）完成自动登录。

## 与上游的耦合点及冲突处理

- 只改 `packages/dsh-desktop-enterprise/` 的企业插件与测试、mychange，不触碰 `src/main/` 等底座；deep-link 默认协议白名单沿用前一项修复（含 `bisheng`/`bisheng-dev`）。
- 复用现有 `submitManualTicket` / `/api/enterprise.login.manual` 流程和已缓存的 `pendingLogin`（authId/state/codeVerifier），未新增后端接口、依赖或签名。
- 平台端对应改动在同批 `bisheng` 分支（`09-personal-account-login-return-ticket.md`）；上游若改深链 query 解析或手动票据兑换路径，需同时保留 `identity_ticket` 的透传并在 `authorizing` 状态下消费。

## 合并后的验证命令

```bash
node node_modules/vitest/vitest.mjs run test/enterprise-deep-link.test.ts test/enterprise-contract.test.ts test/enterprise-insecure-confirm-view.test.mjs --reporter=dot
node scripts/verify-upstream-boundary.mjs
node node_modules/typescript/bin/tsc --noEmit -p tsconfig.node.json
git diff --check
```

## 已知限制

- 仅在桌面端 `phase === 'authorizing'` 且 `base` 相同时自动兑换；过期、已连接或不同 base 时仍走原有确认/拒绝行为。
- 票据会出现在自定义协议 URL 与 `process.argv` 中，属一次性 60 秒票据；依赖系统协议的进程参数可见性边界。
- iframe 回调仍保留用于允许访问 loopback 的部署；HTTPS/本机开发下 iframe 与深链竞态未做真实 E2E 验证，票据被任一路径消费后另一路径会失败。
- 本轮只修「返回客户端」自动完成登录，不修改平台注册方式、不改变 `dsh-management.launch_url` 的协议配置；真实环境完整流程需重装桌面端后复验。
