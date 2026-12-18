# 10 个人账号：登录深链检查接受旧协议

## 改了什么

- `packages/dsh-desktop-enterprise/deep-link.js`
  - `parseEnterpriseLoginDeepLink` 的默认协议白名单加上旧协议 `bisheng`、`bisheng-dev`，与 `login-link.ts` 的协议解析白名单保持一致。
- `test/enterprise-deep-link.test.ts`
  - 新增旧协议 `bisheng://login` 默认可解析的用例。
- `test/enterprise-contract.test.ts`
  - 新增 `POST /api/enterprise.deep-link.inspect` 接受旧协议登录链接的回归用例。

## 为什么

上一项修复注册了旧协议后，点击登录成功页的「返回客户端」可以唤起三云Buddy 了；但渲染层把 `bisheng://login?server=...` 交给本地 `/api/enterprise.deep-link.inspect` 后，`inspectUrlOptions()` 没有传 `protocols`，`deep-link.js` 的默认白名单只有 `sanyunbuddy` / `sanyunbuddy-dev`，于是报“The enterprise login link has an unsupported destination.”，确认界面不出现。

## 与上游的耦合点及冲突处理

- 仅改 `packages/dsh-desktop-enterprise/` 及同 PR 的测试、mychange，不触碰底座代码。
- 复用 `deep-link.js` 已有的 `protocols` option 与 `login-link.ts` 已有的旧协议白名单语义，不改深链格式或登录载荷。
- 上游更新深链解析时保留「当前协议 + 旧协议」两组都接受。

## 合并后的验证命令

```bash
node node_modules/vitest/vitest.mjs run test/enterprise-deep-link.test.ts test/enterprise-contract.test.ts --reporter=dot
node scripts/verify-upstream-boundary.mjs
node node_modules/typescript/bin/tsc --noEmit -p tsconfig.node.json
git diff --check
```

## 已知限制

- 仅修改深链检查；不改服务端 `dsh_management.launch_url` 的 `bisheng://login` 现值。
- macOS 旧协议依赖 Info.plist 声明，未验证。
