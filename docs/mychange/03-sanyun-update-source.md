# 03 · 三云Buddy 自有更新源

> 本文记录把桌面端更新源从上游 `dshdesktop.com` 切换到三云下载站与独立 ModelScope 目录的全部改动。
>
> - 仓库：`bisheng-desktop`（Electron 桌面壳，下游派生自 `dataelem/dsh-desktop`）
> - 分支：`feat/sanyun-update-source` → `sanyun-main`
> - 上游基线：`sanyun-main` @ `43dc3cbc`
> - 记录时间：2026-12-06

## 0. 一句话原则

**三云Buddy 只从 `https://sanyunbuddy.sycjlht.com/zh/enterprise/` 读取更新，产物只写入 ModelScope 的 `releases/sanyunbuddy/` 前缀；不能复用旧产品线的 `releases/latest`（那里是 1.3.1 上游品牌包）。**

## 1. 改了什么

### 1.1 客户端配置

| 文件 | 改动 |
|---|---|
| `package.json` | 顶层 `dshDesktopUpdates.updatesBaseUrl`、`build.extraMetadata.dshDesktopUpdates.updatesBaseUrl` 均改为 `https://sanyunbuddy.sycjlht.com/zh/enterprise/`；`build.publish[0].url` 改为 `https://sanyunbuddy.sycjlht.com/zh/enterprise/latest/`。三处必须同值。 |

运行时读取安装包 `package.json` 的 `dshDesktopUpdates`；`src/main/update/update-config.ts` 的 `DEFAULT_UPDATE_CONFIG` 仍指向上游，但因为 package 显式配置存在，不会回落到默认值。未修改 `src/main/update/**`（不在下游边界白名单）。

### 1.2 发布与归档流水线

| 文件 | 改动 |
|---|---|
| `.github/workflows/release.yml` | 正式产物从 `releases/latest`、`releases/archive/<version>` 改到 `releases/sanyunbuddy/latest`、`releases/sanyunbuddy/archive/<version>`；预发布改到 `releases/sanyunbuddy/prerelease/...`。 |
| `.github/workflows/backfill-archive.yml` | 补档目录改到 `releases/sanyunbuddy/archive/<version>`，索引由 `bisheng_append_version_index` 写入新前缀。 |
| `.github/scripts/bisheng_append_version_index.py` | 校验 `updatesBaseUrl` 为新下载站；读取/上传 `releases/sanyunbuddy/versions.json`；archiveUrl 规范化为 `https://sanyunbuddy.sycjlht.com/zh/enterprise/archive/<version>/`。 |

`scripts/release/build-version-index.mjs` 保持上游实现不变（不在白名单）；其默认 archiveUrl 由 `bisheng_append_version_index.py` 统一重写。

### 1.3 测试与门禁

| 文件 | 改动 |
|---|---|
| `test/release.test.ts` | 更新 `build.publish` 精确断言，以及 workflow 里归档/预发布/索引路径断言。 |
| `test/shell/rc4-product-boundaries.test.ts` | 更新 `build.publish` 精确断言（该文件是上游测试，通过 `PUBLIC_OVERRIDE` 放行）。 |
| `scripts/downstream-public-overrides.mjs` | 更新 `test/shell/rc4-product-boundaries.test.ts` 的 blob oid 为 `8827179b1a8faa1604468da601160e14a6b61636`，原因改为三云更新源回归覆盖。 |
| `.github/scripts/test_bisheng_append_version_index.py` | 期望的索引路径与新 archiveUrl 前缀。 |

## 2. 为什么

- 原 `build.publish` 与两处 `dshDesktopUpdates` 都指向上游 `https://dshdesktop.com/work/updates/latest/`，正式分发的三云客户端会检查上游更新源。
- 用户已有自己的下载页 `http://sanyunbuddy.sycjlht.com/zh/enterprise/`，但该目录当前只是静态安装包下载页，不是更新 feed；nginx 对不存在路径会回落到下载页 HTML。
- ModelScope 现有 `releases/latest` 是 1.3.1 上游品牌包，如果直接复用，1.0.1 三云客户端会被提示升级到旧品牌 1.3.1。因此新增独立的 `releases/sanyunbuddy/` 前缀，旧产品线继续留在 `releases/latest`。

## 3. 与上游的耦合点及冲突处理

- `package.json`、`test/release.test.ts`、`.github/workflows/release.yml` 都是上游也在维护的文件；冲突时保留三云更新源配置，并重新核对上游新增的发布路径断言。
- `test/shell/rc4-product-boundaries.test.ts` 是上游文件，只能通过 `PUBLIC_OVERRIDE` 的精确 blob oid 放行。任何后续改动都必须同步更新 oid；不能删除或放宽该测试。
- `src/main/update/update-config.ts` 的默认值仍指向上游，这是故意的：底座文件不在下游白名单，且 package 显式配置已覆盖运行时行为。上游若改变配置读取方式，需要重新验证 `package-update-config.ts` 的读取路径。
- `ops/nginx/work-updates.conf` 继续服务旧的 `dshdesktop.com/work/updates/` 网关，不属于三云产品更新链，未改。

## 4. 合并后的验证

```bash
npm run verify:boundary
npx --no-install vitest run test/release.test.ts test/shell/rc4-product-boundaries.test.ts
python3 -m unittest .github/scripts/test_bisheng_append_version_index.py
git diff --check
```

预期：边界门禁通过；上述测试全部通过；`package.json` 三处 URL 与 workflow 路径一致。

服务器侧需要另行部署（本仓库无法自动完成）：

- 下载站 nginx 将 `/zh/enterprise/latest/<asset>`、`/zh/enterprise/versions.json`、`/zh/enterprise/archive/<version>/<asset>` 302 到 ModelScope `releases/sanyunbuddy/` 对应路径。
- 首次发布需把 1.0.1 产物上传到 `releases/sanyunbuddy/latest` 和 `releases/sanyunbuddy/archive/1.0.1`，并生成只含 1.0.1 的 `versions.json`。
- 部署后实测 `latest/latest.yml` 返回 YAML、`versions.json` 返回 JSON，不能返回下载页 HTML。

## 5. 已知限制

- 下载站服务器 `38.55.157.123` 无法从本机 SSH 登录，nginx 与首次产物上传需维护者在宝塔面板/ModelScope 手动执行；代码合入不等于更新链已上线。
- 未做已安装旧版本的真实升级 E2E；本机只验证配置、测试和构建，不声称正式包已能收到更新。
- 版本号仍为 1.0.1：已安装的旧 1.0.1 仍检查上游源；要让旧用户迁到三云源，需要发布一个更高版本（如 1.0.2）。
- 旧 1.3.1 用户仍走上游旧 feed；本次不迁移旧产品线用户。
