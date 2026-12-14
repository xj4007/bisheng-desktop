# 05 · Windows 上禁用 Chromium 原生遮挡跟踪，修复界面定格

## 改了什么

| 层 | 文件 | 改动 |
| --- | --- | --- |
| 企业主进程入口 | `packages/dsh-desktop-enterprise/desktop/main.ts` | 首行导入 `rendering-compat`，先于 `register` 与壳入口执行 |
| 企业主进程入口 | `packages/dsh-desktop-enterprise/desktop/rendering-compat.ts` | Windows 上 `app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion')` |
| 测试 | `test/enterprise-rendering-compat.test.ts` | win32 追加开关、其它平台不追加 |

## 为什么

用户反馈进入桌面端后界面卡死：画面定格、点击没有反应、系统判定 `AppHangB1`，旧安装包同样复现。

在本机（Windows Server 2022 云桌面，只有 Microsoft Basic Render Driver / WARP）实测复现：

- 窗口 `IsWindowVisible=True`、`IsIconic=False`、`IsHungAppWindow=False`，主进程 `WM_NULL` 每次都在 30ms 内响应；
- 页面 `document.visibilityState` 为 `visible`、`hasFocus()` 为 `true`、`setTimeout` 漂移 0–1ms、`elementFromPoint` 命中真实 DOM；
- 但 1.5 秒窗口内 `requestAnimationFrame` 一帧都不触发（0 FPS），强制 `ShowWindow(SW_RESTORE)` + `SetForegroundWindow` 也不恢复；
- 对照：同样被遮挡时加 `--disable-features=CalculateNativeWinOcclusion` 启动，三次采样均 64–65 FPS。

即 Chromium 的原生遮挡跟踪把窗口判为被遮挡后停掉了合成器出帧，并且不再解除；页面不重绘，用户看到的就是「点不动」。触发依赖启动阶段的时序，5 次启动可复现 2 次。

本改动只在 Windows 上关闭该跟踪，让被遮挡窗口继续出帧。上游 `src/main/shell/` 不在下游可改范围，因此落在企业主进程入口的启动顺序最前面。

## 与上游的耦合点

- `packages/dsh-desktop-enterprise/` 是下游独占目录，门禁白名单内，不需要新增白名单条目。
- 依赖 Electron 启动时序：`app.commandLine` 的开关必须在 `app.whenReady()` 之前追加。`main.ts` 的导入顺序即执行顺序，`rendering-compat` 必须保持第一行；上游若调整主进程入口，重新核对这个顺序。
- 若上游修正了遮挡跟踪的停帧问题（或对 `src/main/shell/app.ts` 使用 `backgroundThrottling` 等替代方案），删除本文件与 `main.ts` 的导入即可，无数据或协议兼容问题。

## 合并后的验证

```bash
node node_modules/vitest/vitest.mjs run test/enterprise-rendering-compat.test.ts
npm run typecheck
npm run verify:boundary
```

预期：新增用例通过，类型检查与门禁通过。

实机验收（Windows）：安装包启动后，故意在启动阶段用其它窗口遮住主窗口，再切回前台；界面应持续刷新（`requestAnimationFrame` 有帧），不再定格。这一步无法用现有单测覆盖。

## 已知限制

- 被其它窗口完全遮挡时仍继续渲染，CPU/GPU 占用高于默认行为；桌面端主窗口长期后台时更明显。
- 这是浏览器内核级的规避开关，不保证在所有显卡/远程桌面组合上都是必要条件；若后续上游修复，应移除。
- 无法从主进程直接观测「页面是否出帧」，所以没有加入自动自愈逻辑；本次修的是触发源。
