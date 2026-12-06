# 01 · 品牌替换改动说明（桌面端 bisheng-desktop）

> 本文记录把桌面端用户可见品牌从 **BISHENG / 毕昇** 改为 **三云Buddy** 的全部改动，供后续合并上游 `main` 时判断冲突怎么解。
>
> - 仓库：`bisheng-desktop`（Electron 桌面壳，下游派生自 `dataelem/dsh-desktop`）
> - 分支：`feat/sanyunbuddy-brand` → `sanyun-main`（PR #1）
> - 提交：`7348ea1e`（50 文件，+161/−152）
> - 上游基线：`main` @ `61df98a6`（对应上游 `V0.14.1` / `64c72122…`）
> - 记录时间：2026-12-06

## 0. 一句话原则

**只改显示层品牌；`appId`、用户数据目录、协议 scheme、包名、产物名这些技术标识一个都不动，旧数据与旧协议链接必须继续可用。**

> **2026-12 更新**：本文只覆盖显示层。内部标识随后已在 [`02-internal-id-rename.md`](02-internal-id-rename.md) 全部改为 `sanyunbuddy`（含兼容迁移），两文需一起阅读；下面第 1 节的技术标识表以 02 为准。

## 1. 品牌身份值

| 项 | 正式版 | 开发版 | 定义位置 |
|---|---|---|---|
| 显示名 `productName` | `三云Buddy` | `三云Buddy Dev` | `package.json` → `dshDesktopIdentity.productName` / `build.extraMetadata.productName`；`electron-builder.dev.cjs` |
| 品牌蓝 | `#395BF8` | 同左 | 品牌资产 |
| 图标牌底色 | `#161616` | 同左 | 品牌资产 |

### 技术标识（2026-12 起已由 02 改为 sanyunbuddy）

| 字段 | 现值（02 起） | 旧值（仅兼容别名） |
|---|---|---|
| `appId` | `io.sanyunbuddy` / `io.sanyunbuddy.dev` | 旧安装身份 `io.bisheng` 不再使用 |
| `userDataDirectory` | `sanyunbuddy` | `bisheng`（首次启动迁移） |
| `developmentUserDataDirectory` | `sanyunbuddy-dev` | `bisheng-dev`（首次启动迁移） |
| `protocolScheme` / `schemes` | `sanyunbuddy` / `sanyunbuddy-dev` | `bisheng` / `bisheng-dev` 仍注册为回调别名 |
| 包名 / `artifactName` / `executableName` | `sanyunbuddy*` | `bisheng*` 不再产出 |
| provider 路由 | `sanyunbuddy-enterprise` | `bisheng-enterprise` 仍注册以读取旧配置 |
| 资产文件名 | `build/bisheng-*` | 保留不改 |

> 显示名变化**不会**迁移或改写数据目录（`src/main/shell/product-identity.ts` 的既有契约）。

## 2. 改动清单

### 2.1 产品身份与构建

| 文件 | 改了什么 |
|---|---|
| `package.json` | `dshDesktopIdentity.productName` → `三云Buddy`；`build.extraMetadata.productName` → `三云Buddy`（同文件内有两处 `productName`，都要看） |
| `electron-builder.dev.cjs` | `productName: '三云Buddy Dev'`、`extraMetadata.productName`；`appId`、`executableName`、`deb packageName` 未动 |
| `.github/workflows/release.yml`（6 处） | `.app` 名 `三云Buddy.app`、SMOKE_EXE 路径、Jsign `--name '三云Buddy'`、`signed_test_build --product-name`、release/预发布标题 |
| `.github/scripts/signed_test_build.py` | 默认/参数里的产品名 |
| `bin/start.sh` / `bin/start.bat` | 头部 banner `三云Buddy / DeepSeek Harness Web Service` |

> **包内可执行文件名会随 `productName` 变成 `三云Buddy.app` / `三云Buddy.exe`**，这是 electron-builder 的固有行为。`ops/ci/desktop-artifacts.mjs` 从 `config.productName` 推导内层路径，因此涉及安装包布局的脚本/测试都要跟着改。

### 2.2 企业插件（`packages/dsh-desktop-enterprise/`）

| 文件 | 改了什么 |
|---|---|
| `product-name.js:4` | 兜底 `'三云Buddy'` |
| `client.js:43` | `window.__DSH_PRODUCT_NAME__` 兜底；`:1108-1109` 错误分类键 `三云buddy`（**小写是内部比较键，不是显示文案，别改**） |
| `index.js:1284` | providerName 兜底 `'三云Buddy Enterprise'` |
| `work-ui-client.js` | 旧 `BISHENG_MARK_PATHS`（63 条 path）替换为 `BISHENG_MARK_RECT` + 内嵌 base64 PNG 的 `BISHENG_MARK_IMAGE`（常量名保留属内部标识） |
| `welcome-cases.json:3` | `"三云Buddy 3.0 提示词集"` |
| `desktop/enterprise-service.ts:475`、`desktop/login-callback-server.ts:76` | 设备名/`productName` 兜底 |
| `desktop/mobile/mobile-extension.ts:10`、`desktop/mobile/mobile-pages.ts:53` | 移动端默认产品名 |
| `package.json`、`error-copy.js`、`contract.js`、`openai.js`、`responses.js`、`deep-link.js`、`cloud-tools.js`、`desktop/enterprise-request.ts` | 描述、错误提示、注释中的品牌名 |

> 插件里仍有大量 `BiSheng` 字样是**内部契约/测试 fixture/注释**（provider 路由、mock 契约、错误分类），按工作区规则保留。

### 2.3 品牌资产（`build/`）

| 文件 | 说明 |
|---|---|
| `app-icon.png`、`icon.png` | 1024×1024 RGBA，黑底 `#161616` 圆角牌 + 白三云；`app-icon` 覆盖率约 0.82，`icon` 约 0.96 |
| `icon.ico` | 16/24/32/48/64/128/256 多尺寸 |
| `icon.icns` | 1024 基准，8 个 chunk |
| `logo-light.png` / `logo-dark.png` | 336×192 横版 |
| `bisheng-logo-mark.svg` | 2400×2400，改为「SVG 内嵌 PNG」 |
| `bisheng-logo-horizontal.svg` | 8220×2400，同样内嵌 PNG |
| `startup-whale.gif` | 启动闪屏动画：480×276、47 帧、40ms/帧、总 2760ms；黑底圆角牌 + 白「三云Buddy」字标 + 字幕「正在启动」 |
| `splash.html` | 仅注释说明品牌成品；加载协议、尺寸、`?productName=` 逻辑未变 |

> `build/logo-light.svg` 仓库内零引用，未改。
> `build/brand-mark.svg`（上游鲸鱼）未动——它是 Harness 内核标识，也用于生成 `dsh-loader*.gif`。

### 2.4 下游边界门禁（关键）

`scripts/verify-upstream-boundary.mjs` 的 `ALLOWED_PATTERNS` 新增 4 条（均带中文注释）：

```js
/^build\/logo-light\.png$/,
/^build\/logo-dark\.png$/,
/^build\/startup-whale\.gif$/,
/^build\/splash\.html$/,
```

`test/enterprise-boundary-gate.test.mjs` 同步更新允许清单与反例断言。

> 门禁默认基准 ref 是 `upstream/V0.14.1`，本地缺失会直接报错（"无法验证上游基准 … 禁止回退到 origin/main 或 HEAD~1"）。本地跑法：
>
> ```bash
> git fetch --depth=1200 https://github.com/dataelement/dsh-desktop.git 64c72122a08bf0b2392c62f47a80aadb8b30226f
> git update-ref refs/remotes/upstream/V0.14.1 64c72122a08bf0b2392c62f47a80aadb8b30226f
> npm run verify:boundary
> ```
>
> 注意 `ops/ci/upstream-baseline.json` 里的 commit 才是 CI 用的基准，和 tag `v0.14.1` 指向的 `0f3ac987…` 不是同一个。

### 2.5 测试与文档

- 测试：`test/enterprise-boundary-gate.test.mjs`、`enterprise-product-name*.test.*`、`enterprise-welcome-brand`、`enterprise-update-brand`、`enterprise-release-workflow`、`enterprise-client-bridge`、`enterprise-linux-installer`、`enterprise-mobile-pages`、`enterprise-v131-enterprise-chat-view`、`enterprise-web-auth`、`product-release`、`release`、`shell/*` 等，断言同步改新品牌名。
- 文档：`docs/downstream-product-display-name.md`（显示名契约与品牌资产说明）、`docs/downstream-release-validation.md`（`JSIGN_NAME=三云Buddy`）。
- `docs/desktop-product-identity.md` 属 `PUBLIC_OVERRIDE` 精确 oid 条目；02 改身份契约时已同步更新 oid 与内容。

## 3. 合并上游冲突处理手册

### 3.1 流程

```bash
# 1) main 只同步上游
git fetch upstream
git checkout main && git merge upstream/main

# 2) 集成分支合并 main
git checkout sanyun-main && git merge main
```

### 3.2 按冲突类型处理

| 冲突位置 | 处理方式 |
|---|---|
| `package.json` / `electron-builder*.cjs` | 采用上游新字段与结构，把 `productName` 改回 `三云Buddy` / `三云Buddy Dev`；`appId`、`userDataDirectory`、`protocolScheme`、包名、产物名按 [02](02-internal-id-rename.md) 保持 `sanyunbuddy*`，两个 legacy 目录字段不能丢 |
| `release.yml` | 采用上游流水线改动，重新应用产品名相关的 6 处（`.app` 名、SMOKE_EXE、Jsign、signed_test_build、两个标题） |
| 企业插件文案 | 采用上游逻辑，展示文案换 `三云Buddy`；provider 路由见 02（新路由 `sanyunbuddy-enterprise`，旧路由 `bisheng-enterprise` 仅兼容保留）；`三云buddy` 小写比较键等内部标识保留 |
| `work-ui-client.js` | 若上游改了品牌图形渲染，保留上游结构，把我们内嵌的三云图重新贴回；不要恢复旧的 path 数组 |
| `build/*.png|ico|icns|gif` | 一律保留我方（ours）。上游更新的是 DSH/BISHENG 的图形，与我们无关 |
| `build/splash.html` | 保留上游结构；确认动画文件名、480×276、字幕与背景三性质不变（`boot-cover.ts` 依赖） |
| 门禁 `ALLOWED_PATTERNS` | 合并双方规则，确认 4 条品牌路径还在；若上游重构了门禁脚本，按新结构重新加并跑测试 |
| 测试断言 | 品牌断言改 `三云Buddy`；上游新增契约断言保留 |
| `PUBLIC_OVERRIDE` 列表 | **重点**：18 条按 blob oid 精确放行。若合并导致这些文件内容变化（例如 `docs/desktop-product-identity.md`、`src/main/shell/product-identity.ts`），oid 会失效、门禁报错——需要评审后更新 `scripts/downstream-public-overrides.mjs` 的 oid |
| `docs/desktop-product-identity.md` 等 | 已在 02 中按新身份契约更新并同步 oid；后续若再改必须同步更新 `scripts/downstream-public-overrides.mjs` |

### 3.3 上游新增品牌文案的巡检

```bash
git grep -n -I -E 'BISHENG|毕昇|BiSheng' -- \
  packages/dsh-desktop-enterprise build bin \
  .github scripts docs
```

分类：内部标识/契约/fixture 保留；用户可见文案改 `三云Buddy`；`build/` 下只应命中二进制与 `bisheng-logo-*` 文件名。

## 4. 合并后验证

```bash
npm run verify:boundary      # 下游边界门禁（369 路径）
npm run typecheck            # 配置 + src/main、src/host、src/preload、src/shared、TS 测试
npm test -- test/enterprise-product-name.test.ts test/enterprise-boundary-gate.test.mjs  # 定向
npm run build                # 编译
git diff --check
```

完整回归：`npm test`（上游 290+ 契约 + 商业层用例）。装了依赖才跑；未装时不要声称通过。

## 5. 已知限制与风险

- **包内名称变化**：安装包内 `.app` / `.exe` 叫 `三云Buddy.app` / `三云Buddy.exe`。快捷方式、自更新、覆盖升级建议在真实安装环境实测一次。
- **签名**：Jsign 名称改中文后需确认签名工具/证书对 UTF-8 名称的处理；`test/product-release` 只覆盖参数校验，不替代真机签名。
- **启动闪屏**：GIF 由脚本生成，若上游改 `boot-cover.ts` 的宽高比或背景色，需要同步重做动画。
- `build/logo-light.svg` 零引用，替换 `logo-dark.png` 后无需改它。
- 真实 Electron 安装、签署、升级与浏览器视觉验收本次未执行。

## 6. 变更记录

| 日期 | 内容 |
|---|---|
| 2026-12-06 | 初始版本：显示名 BISHENG → 三云Buddy，提交 `7348ea1e` |
