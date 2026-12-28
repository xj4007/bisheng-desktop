# 14 适配上游 main（942084e9）：云端工作台等新功能的品牌与协议适配（桌面端）

## 改了什么

把 `main`（纯上游镜像，已合并 `upstream/main`）合入 `sanyun-main`。冲突按「二开标识与兼容分支保留、上游新结构接受」处理；合并后上游新增代码里的品牌名与协议仍写死为 `BISHENG` / `bisheng://`，在二开边界内做以下适配（27 个文件，均在企业包、`scripts/`、`test/`）。

企业插件（`packages/dsh-desktop-enterprise/`）：

| 文件 | 改动 |
|---|---|
| `client.js` | 新增 `LEGACY_BISHENG_PROVIDER_ROUTE = 'bisheng-enterprise'` 与 `providerOwnerSelector()`；模型名解析与 `findTrigger` 同时认 `sanyunbuddy-enterprise` 与旧路由 |
| `cloud-publish-tools.js`、`workbench-cloud.js`、`model-transport.js`、`desktop/workbench-link.ts`、`desktop/enterprise-request.ts`、`desktop/enterprise-service.ts` | 上游云端工作台新增的用户可见文案 BiSheng / BISHENG → 三云Buddy；`device_label` 缺省值改「三云Buddy」；`desktop/workbench-link.ts` 版本冲突提示里的兜底发布链接 `bisheng://workbench/publish?...&rebase=online` → `sanyunbuddy://workbench/publish?...&rebase=online`；`bisheng_cloud_workbench` 等内部标识不动 |
| `desktop/login-link.ts` | 上游新增的 `parseWorkbenchLink` / `workbenchLinkFromArgv` 改用 `[enterpriseLoginProtocol(), ...LEGACY_ENTERPRISE_LOGIN_PROTOCOLS]`：`sanyunbuddy://workbench/...` 与旧 `bisheng://workbench/...` 都接受 |
| `desktop/login-controls/build.mjs` | 上游按「字母 + 8 笔 B 标」解析横版 logo 的 `<path d>`，二开横版 logo 是透明底词标 `<image>`，原逻辑会抛 `Unexpected BISHENG horizontal logo geometry`；改为取 `<image>` 标签（缺失则抛 `Missing 三云Buddy horizontal logo image`） |
| `openai.js` | `parseSseEvents` 跟随上游补 `requestId` 参数 |
| `work-ui-client.js`、`workbench-collection-client.js` | 文案表按上游改成 `zh:` / `en:` 分组键 |

公共文件与脚本：

| 文件 | 改动 |
|---|---|
| `packages/dsh-desktop-workbenches/client.js`（上游新增的 Agent 提示词） | 提示词里的 BISHENG → 三云Buddy、`bisheng://workbench/...` → `sanyunbuddy://workbench/...`；保留 `bisheng_cloud_workbench`、`.bisheng/`、`bisheng-app.yaml` 等内部标识 |
| `scripts/downstream-public-overrides.mjs` | 更新 3 个公共文件的白名单 oid：`packages/dsh-desktop-workbenches/client.js`、`test/release-ci-scheduling.test.mjs`、`test/workbench-client.test.mjs` |
| `scripts/web-runtime-version.mjs` | `WEB_HARNESS_VERSION` `0.2.3-alpha.3` → `0.3.0-rc.2`（上游 `package.json` / `package-lock.json` 已把 `@deepseek-ai/dsh*` 锁到 `0.3.0-rc.2`，却漏改这个脚本；保持旧值会让 `checkWebHarnessVersion` 在 staging 时直接抛 `Expected @deepseek-ai/dsh@0.2.3-alpha.3`） |

测试 12 个（`test/enterprise-*.test.*`、`test/release-ci-scheduling.test.mjs`、`test/workbench-client.test.mjs`）：断言同步为三云Buddy 文案、新旧协议与新旧 provider 路由。

## 为什么

上游 `main` 引入云端工作台等功能，新增代码里的品牌名与协议按上游 `BISHENG` / `bisheng://` 写死；二开约定要求用户可见品牌统一为三云Buddy、协议为 `sanyunbuddy`，同时保留旧协议与旧 provider 路由兼容，避免升级后旧安装或旧深链失效。

## 与上游的耦合点及冲突处理

- 冲突 15 个文件：`ops/ci/upstream-baseline.json`、`package.json`、`packages/dsh-desktop-enterprise/{client,cloud-tools,contract.d.ts,contract,index,openai,work-ui-client,workbench-collection-client}.js`、`packages/dsh-desktop-enterprise/desktop/{enterprise-request,enterprise-service}.ts`、`scripts/downstream-public-overrides.mjs`、`test/enterprise-broker-state.test.mjs`、`test/enterprise-desktop-ui-runtime.test.mjs`。`package.json` 保留二开的 `sanyunbuddy` 标识、更新源与产物名（版本 1.0.1）；`ops/ci/upstream-baseline.json` 保留二开门禁基准（`V0.14.1` / `8f5c53ca`）。
- `packages/dsh-desktop-workbenches/client.js` 属于公共底座文件，只做品牌与协议字符串替换并登记到 `PUBLIC_OVERRIDE_BY_FILE`。以后合并上游若该文件再次变化，必须同步更新 oid，否则 `node scripts/verify-upstream-boundary.mjs` 会报底座漂移。
- 启动登录门禁页的平台地址只读规则不在本次合并提交里，见 `13-login-gate-server-readonly.md`。

## 合并后的验证

```bash
node node_modules/vitest/vitest.mjs run <16 个相关测试文件>   # Test Files 1 failed | 15 passed，Tests 2 failed | 541 passed (543)
node node_modules/vitest/vitest.mjs run test/enterprise-release-workflow.test.mjs   # 11 passed（PATH 含 Git bin/usr/bin）
node node_modules/typescript/bin/tsc --noEmit -p tsconfig.node.json   # 通过
node scripts/verify-upstream-boundary.mjs   # 通过，738 个文件
```

16 个文件整跑里的 2 个失败都在 `test/enterprise-release-workflow.test.mjs`：`spawnSync bash ENOENT` 是环境问题（Windows 上 `bash` 不在 PATH），把 Git 的 `bin`/`usr/bin` 加入 PATH 后该文件 11 passed。

## 已知限制

- 登录页品牌区：上游入场动画按 `<path>` 笔画设计，二开词标 `<image>` 下 `.intro .mark path` / `.intro .letters` 规则不再命中，品牌区为静态词标（容器级动画保留）。
- 工作台提示词与深链已改为 `sanyunbuddy://`；若网页侧仍下发 `bisheng://workbench/...`，依赖客户端的旧协议兼容分支接收。
