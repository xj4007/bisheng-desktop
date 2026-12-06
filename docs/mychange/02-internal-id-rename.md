# 02 · 内部标识改名（bisheng → sanyunbuddy）

> 本文记录把桌面端内部技术标识从 **bisheng** 改为 **sanyunbuddy** 的全部改动，是 `01-brand-rebrand.md` 的续篇：01 只改显示层，本文改应用身份、安装包与协议。
>
> - 仓库：`bisheng-desktop`（Electron 桌面壳，下游派生自 `dataelem/dsh-desktop`）
> - 分支：`feat/internal-id-rename` → `sanyun-main`
> - 上游基线：`sanyun-main` @ `5d1456b6`
> - 记录时间：2026-12-06

## 0. 一句话原则

**技术标识统一为 `sanyunbuddy`；旧 `bisheng` 数据目录、旧协议链接、旧 provider 配置必须能被兼容读取，不能因为改名丢会话或断 SSO 回调。**

## 1. 改名对照

| 项 | 旧值 | 新值 | 定义位置 |
|---|---|---|---|
| `appId` | `io.bisheng` / `io.bisheng.dev` | `io.sanyunbuddy` / `io.sanyunbuddy.dev` | `package.json` → `build.appId`；`electron-builder.dev.cjs` |
| `userDataDirectory` | `bisheng` | `sanyunbuddy` | `package.json` → `dshDesktopIdentity`（顶层与 `build.extraMetadata` 各一处） |
| `developmentUserDataDirectory` | `bisheng-dev` | `sanyunbuddy-dev` | 同上 |
| `protocolScheme` | `bisheng` / `bisheng-dev` | `sanyunbuddy` / `sanyunbuddy-dev` | `package.json` → `dshDesktopIdentity`；`electron-builder.dev.cjs` |
| 包名 | `dsh-desktop` / `bisheng-dev` | `sanyunbuddy` / `sanyunbuddy-dev` | `package.json` → `name`；`electron-builder.dev.cjs` → `extraMetadata.name`、`deb.packageName` |
| 产物名 | `bisheng-*` / `bisheng-dev-*` | `sanyunbuddy-*` / `sanyunbuddy-dev-*` | `package.json` → `build.artifactName`、`linux.artifactName`、`nsis.artifactName`、`linux.executableName` |
| provider 路由 | `bisheng-enterprise` | `sanyunbuddy-enterprise` | `packages/dsh-desktop-enterprise/index.js`、`client.js`、`work-skills.js` |
| 安装后置脚本 | `build/bisheng-linux-after-install.tpl` | `build/sanyunbuddy-linux-after-install.tpl` | `package.json` → `build.deb.afterInstall` |
| Web 运行时产物 | `bisheng-web-runtime-*` | `sanyunbuddy-web-runtime-*` | `scripts/pack-web-runtime.mjs`、`.github/workflows/build-web-runtime.yml` |

### 保留的旧值（兼容，不要当残留删）

| 位置 | 值 | 用途 |
|---|---|---|
| `dshDesktopIdentity.legacyUserDataDirectory` | `bisheng` | 首次启动迁移旧正式版用户数据 |
| `dshDesktopIdentity.legacyDevelopmentUserDataDirectory` | `bisheng-dev` | 首次启动迁移旧开发版数据 |
| `packages/dsh-desktop-enterprise/desktop/login-link.ts` | `LEGACY_ENTERPRISE_LOGIN_PROTOCOLS = ['bisheng', 'bisheng-dev']` | 旧 SSO 登录链接仍能唤起应用 |
| `packages/dsh-desktop-enterprise/index.js` | `LEGACY_BISHENG_PROVIDER_ROUTE = 'bisheng-enterprise'` | 已保存配置里的旧 provider 仍能匹配 |
| `packages/dsh-desktop-enterprise/desktop/legacy-settings-migration.ts` | `LEGACY_PROVIDER = 'bisheng-enterprise'` | 清理旧版预览配置，不能改 |

## 2. 改动清单

### 2.1 应用身份与打包

| 文件 | 改了什么 |
|---|---|
| `package.json` | `name` → `sanyunbuddy`；两处 `dshDesktopIdentity`（顶层与 `build.extraMetadata`）改 `sanyunbuddy` 系列并新增两个 legacy 字段；`build.appId`、`build.artifactName`、`linux.executableName`、`linux.artifactName`、`deb.packageName`、`deb.afterInstall`、`nsis.artifactName`、`protocols[0].schemes` |
| `package-lock.json` | 根包名同步 |
| `electron-builder.dev.cjs` | 全部开发版标识（appId、schemes、extraMetadata.name、artifactName、executableName、linux.artifactName、deb.packageName、nsis.artifactName） |
| `build/bisheng-linux-after-install.tpl` → `build/sanyunbuddy-linux-after-install.tpl` | `git mv` 重命名（内容无品牌字面量） |
| `.github/workflows/release.yml` | 产物路径与文件名、SMOKE_USERDATA、`--artifact-prefix`、release 资产校验参数 |
| `.github/workflows/build-web-runtime.yml` | Web 运行时产物目录与 artifact 名 |
| `scripts/verify/verify-release-assets.mjs` | 默认 `artifactPrefix` 改 `sanyunbuddy` |
| `scripts/pack-web-runtime.mjs` | 默认输出目录与 package name |

### 2.2 产品身份与协议

| 文件 | 改了什么 |
|---|---|
| `src/main/shell/product-identity.ts` | `DesktopIdentityMetadata` 新增可选 `legacyUserDataDirectory` / `legacyDevelopmentUserDataDirectory`；新增 `optionalDirectory()` 与 `userDataPath()`；解析身份时按“新目录不存在且旧目录存在 → rename 一次”处理，失败则继续用旧路径 |
| `packages/dsh-desktop-enterprise/desktop/login-link.ts` | 新 scheme `sanyunbuddy` / `sanyunbuddy-dev`；注册时追加旧 scheme 作为兼容别名 |
| `packages/dsh-desktop-enterprise/deep-link.js` / `deep-link.d.ts` | 常量与类型声明同步新 scheme |
| `packages/dsh-desktop-enterprise/index.js` / `index.d.ts` | provider 路由改 `sanyunbuddy-enterprise`；新增旧路由常量并在注册/替换时同时挂新旧两条 |
| `packages/dsh-desktop-enterprise/client.js` / `work-skills.js` | 前端 provider 常量同步 |

### 2.3 门禁

`scripts/verify-upstream-boundary.mjs` 新增：

```js
// 三云Buddy 品牌打包脚本与安装后置脚本，属于下游发布配置。
/^build\/sanyunbuddy-/,
```

`test/enterprise-boundary-gate.test.mjs` 同步更新允许清单与反例断言。

`scripts/downstream-public-overrides.mjs` 更新了 4 个 blob oid：`src/main/shell/product-identity.ts`、`test/shell/product-identity.test.ts`、`test/linux-packaging.test.ts`、`test/packaged-layout.test.mjs`；另更新 `docs/desktop-product-identity.md` 的 oid（文档已同步新契约）。

### 2.4 测试

- `test/shell/product-identity.test.ts`：fixture 改 `三云Buddy`/`sanyunbuddy` 系列；新增 legacy 目录迁移两个用例（旧目录 rename 成功、目标已存在则保留旧目录）。
- `test/linux-packaging.test.ts`、`test/packaged-layout.test.mjs`、`test/product-release.test.mjs`、`test/verify-release-assets.test.mjs`、`test/signed-test-build.test.ts`、`test/release.test.ts`：产物名、`appId`、`executableName`、deb 包名断言改新值。
- `test/enterprise-deep-link.test.ts`、`test/enterprise-contract-import.test.ts` 与 provider 相关测试：scheme、provider 常量改新值（旧 scheme 拒绝用例保留）。

## 3. 上游冲突处理

| 冲突位置 | 处理方式 |
|---|---|
| `package.json` / `electron-builder*.cjs` | 采用上游新字段与结构，把 `sanyunbuddy` 系列标识重新应用；`legacyUserDataDirectory` 两个字段不能丢 |
| `src/main/shell/product-identity.ts` | 该文件在 `PUBLIC_OVERRIDE` 按 blob oid 放行。采用上游逻辑后，把 legacy 目录迁移逻辑重新贴回，并更新 `scripts/downstream-public-overrides.mjs` 的 oid |
| `docs/desktop-product-identity.md` | 同样在 `PUBLIC_OVERRIDE`；内容变化必须同步 oid |
| `release.yml` / `build-web-runtime.yml` | 采用上游流水线改动，重新应用 `sanyunbuddy` 产物名与 `--artifact-prefix` |
| `login-link.ts` / `deep-link.*` / `index.js` provider 常量 | 采用上游逻辑，保留新路由与新 scheme；旧 scheme、旧路由的兼容别名必须留下 |
| 门禁 `ALLOWED_PATTERNS` | 合并双方规则，确认 `build/sanyunbuddy-*` 规则还在 |

## 4. 合并后验证

```bash
npm run verify:boundary
npx vitest run test/shell/product-identity.test.ts test/linux-packaging.test.ts test/packaged-layout.test.mjs test/product-release.test.mjs test/release.test.ts test/enterprise-boundary-gate.test.mjs
npm run typecheck
git diff --check
```

完整回归用 `npm test`（上游契约 + 商业层）。真实 Electron 安装/升级、旧目录迁移的真机验证需要单独执行，不能只靠单测。

## 5. 已知限制

- **安装身份变化**：`appId` 从 `io.bisheng` 改为 `io.sanyunbuddy`，旧安装版本不会按同一应用身份自动升级到新包；Windows 安装目录/快捷方式、macOS 应用标识都会变，需要一次干净安装或专门迁移。
- **产物名变化**：发布流水线、下载页、更新源文件名全部改为 `sanyunbuddy-*`；旧更新源无法继续分发新包，需要同步更新发布配置。
- **provider 路由改名**：已保存的旧 provider 配置仍在 `legacy-settings-migration` 清理范围内；若用户配置中引用了旧路由，本次通过同时注册旧路由保证可用。
- **userData 迁移**：只在启动时尝试一次 `rename`；跨盘/权限不足会回退使用旧目录，需要人工处理。
- 真实安装、签署、升级、旧版本数据迁移的实测本次未执行。
