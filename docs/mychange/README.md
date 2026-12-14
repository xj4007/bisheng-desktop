# 二开改动记录（mychange）

本目录记录三云Buddy 对上游 `dataelem/dsh-desktop` 的二开改动，供后续合并上游时判断冲突怎么解。

## 命名

`NN-<slug>.md`，两位序号递增，本仓库内唯一：

| 文件 | 内容 |
|---|---|
| `01-brand-rebrand.md` | 品牌替换：BISHENG / 毕昇 → 三云Buddy |
| `02-internal-id-rename.md` | 内部标识改名：bisheng → sanyunbuddy（appId / userData / scheme / 包名 / 产物名 / provider 路由） |
| `03-sanyun-update-source.md` | 更新源切换：上游 dshdesktop.com → 三云下载站 + ModelScope `releases/sanyunbuddy` |
| `04-sanyun-main-ci.md` | CI：PR 目标为 sanyun-main 时触发边界门禁与核心检查 |
| `03-web-import-actions.md` | 网页版数据导入页：操作按钮固定在卡片底部，内容区滚动 |
| `05-windows-occlusion-freeze.md` | Windows 关闭 Chromium 原生遮挡跟踪，修复界面定格 |

## 什么时候写

每开发一个新功能、做一次上游没有的改造或修复，**在同一个 PR 里**新增一份。纯上游同步（`main` 合并 `upstream/main`）不需要写。

## 每份至少包含

1. **改了什么**：按层列出文件与改动点（企业插件 / build 资产 / 打包配置 / 门禁 / 测试）
2. **为什么**：二开需求与约束
3. **上游耦合点**：哪些文件上游也在改；冲突时保留哪边、如何判断；`PUBLIC_OVERRIDE` 的 blob oid 注意事项
4. **合并后的验证**：命令、预期结果、无法自动验证的部分
5. **已知限制**

## 分支模型

- `main`：纯上游镜像，只同步上游，不承载二开提交
- `sanyun-main`：二开集成分支，所有二开改动先合入这里
- `feat/*`、`fix/*`：从 `sanyun-main` 拉出，PR 合回 `sanyun-main`

完整流程（含上游更新命令）见仓库根 [`AGENTS.md`](../AGENTS.md) §0。
