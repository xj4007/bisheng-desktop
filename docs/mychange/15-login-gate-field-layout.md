# 15 启动登录门禁：地址提示不再挤压密码框（桌面端）

## 改了什么

- `packages/dsh-desktop-enterprise/desktop/login-gate-page.ts`
  - `--fields-height` 补上 `#serverHint` 的占位（`margin-top: 6px` + `line-height: 18px`，共 24px）。
  - 删除 `#loginFields` 的 `max-height: var(--fields-height)`，并把子项禁止压缩的选择器从 `:not(#passwordFields)` 扩到所有子项（`#loginFields > * { flex: none; }`）。
  - 服务地址提示折行时由 `#passwordFields` 按内容自然撑开，多出的高度向下推开操作按钮，不再压缩 `#passwordFields`。
- `test/enterprise-login-gate-runtime.test.ts`（真实 Electron 渲染进程）
  - 在原有门禁用例之后增加 `field-layout` 探测：中/英文界面分别在有部署地址与未配置地址两种状态下测量 `#password`、`#passwordFields`、`#passwordLogin`、`#serverHint` 的包围盒，断言密码输入框底边不超出 `#passwordFields`，且与登录按钮之间至少留 23px。

## 为什么

桌面端登录实测时发现：启动登录门禁页一旦 `#serverHint` 显示（例如地址未配置的红色提示，或中文界面较长的「地址由管理员在部署配置中指定，不可修改」），密码输入框会被上下裁掉约 17px，只剩半截。

根因是 `#loginFields` 只有 `--fields-height` 计算的固定最大高度，且该公式漏算了 `#serverHint` 的 24px；同时 `#passwordFields` 是唯一没有 `flex: none` 的子项，flex 布局便优先压缩它。真实渲染进程测试修复前稳定复现：`passwordBottom: 447`、`passwordFieldsBottom: 430`。

## 与上游的耦合点及冲突处理

- 改动只在企业包的 `login-gate-page.ts` 样式模板中，属于 `13-login-gate-server-readonly.md` 引入的 `#serverHint` 的配套布局修正；不碰底座（`src/main/`、`src/preload/`、`patches/` 等）。
- `login-controls/controls.jsx`、`login-gate-controller.ts`、`login-gate-view.ts` 与 `parseAction` 协议均未改，不做新的拆封或结构调整。
- 以后合并上游时，若上游调整 `#loginFields` / `#passwordFields` / `.reveal` 的 flex 布局，保留两点语义：
  1. `#passwordFields` 不得被压缩（所有 `#loginFields` 直接子项 `flex: none`）；
  2. 提示（`#serverHint`、`#status`、`#error`）显示或折行时，登录按钮应随内容向下移动，而不是裁切输入控件。
- 上游若为字段区引入新的固定高度或 `max-height`，需把 `#serverHint` 的间距与行高重新计入，或同样让内容撑开。

## 合并后的验证

```bash
node packages/dsh-desktop-enterprise/desktop/login-controls/build.mjs   # login:prepare
node node_modules/vitest/vitest.mjs run \
  test/enterprise-login-gate-runtime.test.ts \
  test/enterprise-login-gate-view.test.ts \
  test/enterprise-login-gate-controller.test.ts \
  test/enterprise-client-bridge.test.mjs \
  test/enterprise-package.test.ts
# 已实测：5 files passed, 123 tests passed；真实渲染进程输出 PASS field-layout

node node_modules/typescript/bin/tsc --noEmit -p tsconfig.node.json   # 退出码 0
node scripts/verify-upstream-boundary.mjs                              # 481 个文件边界检查通过
git diff --check
```

修复前先运行了 `enterprise-login-gate-runtime.test.ts`：真实渲染进程断言失败（`passwordBottom: 447` > `passwordFieldsBottom: 430`）；修复后同一断言通过。

## 已知限制

- 运行时回归只覆盖当前门禁的两种界面语言（中文/英文）与「有地址 / 未配置地址」两组文字长度；更长的自定义提示若折成多行，表单会整体增高并把按钮继续下推。
- 真实打包安装包的手工复测未在本记录中重复；本轮以真实 Electron 渲染进程夹具的包围盒断言为准。
