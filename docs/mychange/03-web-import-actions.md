# 03 · 网页版数据导入页操作按钮常驻

> 本文记录「发现网页版数据」导入提示页在小窗口下操作按钮落到视口外的问题修复。
>
> - 仓库：`bisheng-desktop`（Electron 桌面壳，下游派生自 `dataelem/dsh-desktop`）
> - 分支：`fix-web-import-actions` → `sanyun-main`
> - 上游基线：`origin/sanyun-main` @ `43dc3cbc`
> - 记录时间：2026-12-06

## 0. 一句话原则

**卡片高度不超过视口，只有内容区滚动；「从空白开始 / 导入并继续」始终固定在卡片底部。**

## 1. 问题

「发现网页版数据」弹框由 `build/web-import.html` 渲染。卡片里列出 15 个待重新安装的社区插件时，内容自然高度约 938px，而常见窗口内容区约 780px。原来 `.actions` 位于可滚动的 `.content` 末尾，按钮被推到首屏下方约 130px，用户必须先在卡片内滚动才能看到操作入口。

关闭功能本身正常：点右上角 X 会走 `app.quit()`，不写决定文件；点「从空白开始」才写入 `.web-import-decision.json`。本次只修布局，不改导入/跳过协议与决定文件语义。

## 2. 改动清单

### 2.1 页面

| 文件 | 改了什么 |
|---|---|
| `build/web-import.html` | `html, body` 改为 `height: 100%`；`body` 从 grid 居中改为 flex 居中；`.shell` 增加 `max-height: 100%`；`.header` 与新增的 `.actions` footer 设置 `flex-shrink: 0`；`.content` 改为 `flex: 1 1 auto; min-height: 0; overflow-y: auto`；`.actions` 从 `.content` 内移出为 `.shell` 直接子元素，增加 `padding: 16px 32px` 与 `border-top`，去掉 `margin-top: 22px` |

DOM 结构由：

```html
<main class="shell">
  <header class="header">…</header>
  <section class="content">
    …
    <div class="actions">两个按钮</div>
  </section>
</main>
```

改为：

```html
<main class="shell">
  <header class="header">…</header>
  <section class="content">…</section>
  <footer class="actions">两个按钮</footer>
</main>
```

页面脚本、按钮 id、`window.dshWebImport.action()` / `dsh-import://` 回传协议、中英文文案与主题变量均未改动。

### 2.2 门禁

`scripts/verify-upstream-boundary.mjs` 的 `ALLOWED_PATTERNS` 新增两条精确规则：

```js
// 网页版数据导入页：操作按钮固定在卡片底部、内容区滚动，避免小窗口下按钮落到视口外。
/^build\/web-import\.html$/,
/^test\/shell\/web-import-page\.test\.ts$/,
```

只放行这两个具体文件，`build/web-import.html.bak` 等前缀相似文件仍被拒绝。

### 2.3 测试

| 文件 | 改了什么 |
|---|---|
| `test/shell/web-import-page.test.ts` | 新增布局契约回归：操作按钮必须在 `.content` 之外的 `.actions` footer；`.shell` 有 `max-height: 100%`；`.content` 有 `overflow-y: auto` 与 `min-height: 0`；`body` 高度为 100% |
| `test/enterprise-boundary-gate.test.mjs` | 白名单正例加入 `build/web-import.html` 与 `test/shell/web-import-page.test.ts`；反例加入 `build/web-import.html.bak` |

## 3. 上游耦合点与冲突处理

- `build/web-import.html` 是上游文件，上游后续可能调整卡片文案、插件列表或按钮行为。合并上游时**保留上游的脚本与文案语义**，只重新应用本页的布局约束：`.actions` 作为 `.shell` 直接子元素、`.content` 承担滚动、`.shell` 限高。
- 门禁规则是下游新增，合并 `ALLOWED_PATTERNS` 时保留 `build/web-import.html` 与 `test/shell/web-import-page.test.ts` 两条精确规则；不要把 `build/web-import.html` 放宽成 `build/web-import*`。
- 该页面不在 `upstream-baseline.json` 的移植清单内（上游页面直接复用，不属于按模块改写），无需新增 `modules` 条目。

## 4. 合并后验证

```bash
npm test -- test/shell/web-import-page.test.ts test/enterprise-boundary-gate.test.mjs test/release.test.ts
npm run verify:boundary
npm run typecheck
git diff --check
```

真实页面验收：以内容区 780px 高打开 `build/web-import.html?state=…`（15 个插件、中文），确认卡片高度不超过视口、内容区出现滚动条、两个按钮始终可见且可点击；再以更矮的窗口（如 600px）复查按钮仍固定可见。Electron 中的实际弹框需启动应用触发一次导入提示确认。

本地实测（Electron 44.7.0 / Windows，内容区 1024×780）：卡片高 670px，内容区可视 531px、内容高 662px 并出现滚动，footer 底部 739px 小于视口 780px，两个按钮均在视口内且命中测试通过；内容区缩到 600px、520px 高时按钮仍常驻。

本机 `core.autocrlf=true` 时，门禁按工作区字节比较会把已评审的 public override 文件误判为漂移，需先按 LF 检出再跑 `node scripts/verify-upstream-boundary.mjs`；CI 的 LF checkout 不受影响。

## 5. 已知限制

- 本次只调整布局，不改变「关闭窗口不写决定文件、下次启动仍提示」的现有行为。
- 极矮窗口（内容区低于卡片 header + footer 的最小高度）下内容区可能被压到很窄，但按钮仍优先保留；未做额外的极小高度降级布局。
- 页面测试是 HTML/CSS 结构契约，不替代真实浏览器/Electron 的视觉验收。
