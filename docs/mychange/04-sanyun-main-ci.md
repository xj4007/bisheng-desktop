# 04 · PR 合入 sanyun-main 时触发 CI

## 改了什么

| 层 | 文件 | 改动 |
| --- | --- | --- |
| CI 流水线 | `.github/workflows/verify-boundary.yml` | `pull_request.branches` 增加 `sanyun-main`，边界门禁拦截合入集成分支的底座漂移 |
| CI 流水线 | `.github/workflows/bisheng-ci.yml` | 同上，类型检查、构建与回归在集成分支 PR 上执行 |
| 契约测试 | `test/web-runtime-ci-workflows.test.mjs` | `pull_request.branches` 断言同步为四分支 |

`build-web-runtime.yml` 只有 `workflow_dispatch`（Windows 可移植包手工构建），不加 PR 触发；`release.yml` 由 tag 与手工 dispatch 驱动，保持不动。

## 为什么

上游工作流的 `pull_request.branches` 只写了 `main`、`V1.3.1`、`codex/bisheng-unified`。二开的分支模型里 PR 目标是 `sanyun-main`，不在列表内，因此门禁和核心检查在任何二开 PR 上都不会运行——PR 看起来"没有 CI"，实际是从未被触发。

仓库此前 Actions 处于未启用状态（`/actions` 页显示 No workflows found），已通过 API 启用；启用后仍只有新推送的工作流会注册，因此需要这次提交让两个工作流随分支推送重新注册。

## 与上游的耦合点

- 两个工作流文件都在门禁白名单内（`/^\.github\/workflows\/(?:release|build-web-runtime|verify-boundary|bisheng-ci|backfill-archive)\.yml$/`），本改动不新增白名单条目。
- 上游若调整 `pull_request.branches` 或 workflow 结构，冲突时保留上游的 job 与步骤内容，只把 `sanyun-main` 加回分支列表；`test/web-runtime-ci-workflows.test.mjs` 的断言按合并后的实际列表同步。
- 工作流仍保持 `contents: read`、checkout 不保留凭据、固定 Node 24.15.0，未引入 secrets 或发布动作，契约测试会拦。

## 合并后的验证

```bash
node node_modules/vitest/vitest.mjs run test/web-runtime-ci-workflows.test.mjs test/enterprise-boundary-gate.test.mjs
npm run verify:boundary
```

预期：工作流契约与白名单用例全绿，门禁报告通过。

远侧验收：向 `sanyun-main` 提 PR 后，仓库 Actions 页应出现 `Downstream Boundary Gatekeeper` 与 `BiSheng core checks` 两条运行；`bisheng-ci` 每日 PR 只有 `darwin/arm64` 一个原生目标（全矩阵需手动 dispatch 并勾选 extended）。

本地注意：`test/enterprise-release-workflow.test.mjs` 的两个用例需要 `bash`，Windows 上需 Git Bash 在 PATH 内，否则报 `spawnSync bash ENOENT`；Linux/macOS runner 无此问题。

## 已知限制

- 首次推送时 GitHub 才注册工作流；若某次运行未出现，先确认该 commit 是否真正修改了 workflow 文件被推送。
- `bisheng-ci` 单次约 30–90 分钟（`npm ci` 含 Office/PPT 运行时准备与 macOS 构建），PR 上会显示较长时间的 pending，不是卡死。
- 工作流改动自身的 check 结果不能替代本地门禁与测试结论。
