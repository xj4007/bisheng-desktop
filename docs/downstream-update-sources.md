# 三云Buddy 更新与版本切换源

## 统一配置

三云Buddy 使用自己的下载站作为更新入口。产品更新配置必须与 electron-builder publish 保持一致：

```json
{
  "dshDesktopUpdates": {
    "updatesBaseUrl": "https://sanyunbuddy.sycjlht.com/zh/enterprise/",
    "strategy": "feed"
  }
}
```

`build.publish.url` 对应为 `https://sanyunbuddy.sycjlht.com/zh/enterprise/latest/`。该配置同时存在于顶层 `dshDesktopUpdates`（开发执行）和 `build.extraMetadata.dshDesktopUpdates`（安装包），两处必须同值；只改其中一处会导致开发态或安装态回落到上游默认源。

- 最新版本：`https://sanyunbuddy.sycjlht.com/zh/enterprise/latest/`
- 可切换版本目录：`https://sanyunbuddy.sycjlht.com/zh/enterprise/versions.json`
- 指定版本下载：`https://sanyunbuddy.sycjlht.com/zh/enterprise/archive/<version>/`
- 对应 ModelScope 仓库：`alexyaojin/bisheng-work`，目录 `releases/sanyunbuddy/latest`、`releases/sanyunbuddy/versions.json`、`releases/sanyunbuddy/archive/<version>`

下载站 nginx 把这四个路径 302 到 ModelScope 的 `releases/sanyunbuddy/` 前缀；不能再使用旧产品线的 `releases/latest`，该目录当前是 1.3.1 上游品牌包，会向 1.0.1 的三云客户端推送错误版本。历史 v1.2.0 / v1.3.0 仍保留在旧的 `https://dshdesktop.com/work/updates/latest/`，不属于三云产品的更新链。

`feed` 策略恢复历史必晟安装包直接读取产品 latest feed 的行为；不调用 upstream 的灰度策略接口，也不在 upstream crash 服务写发布规则。故障上报独立于产品更新，此次不修改其地址、用户确认或报告机制。开发模式不支持自动安装更新的规则保持不变。

## 发布与历史归档

正式发布和历史补档都调用企业 CI helper `bisheng_append_version_index.py`，读取 `releases/sanyunbuddy/versions.json` 的已发布历史，新增版本后将各条 archiveUrl 规范化为三云下载站路径。任何下载/校验失败均中止，不能将空目录覆盖历史。补档 workflow 使用 `alexyaojin/bisheng-work`，不能上传到 `alexyaojin/dsh-desktop`。

发布 workflow 将正式产物上传到 `releases/sanyunbuddy/latest` 和 `releases/sanyunbuddy/archive/<version>`，预发布上传到 `releases/sanyunbuddy/prerelease/...`。`ops/nginx/work-updates.conf` 仍服务旧的 `dshdesktop.com/work/updates/` 网关，不随三云产品更新源改动。

## 部署与验证前提

本仓库只定义配置和流水线；下载站的 nginx 路由必须由维护者在宝塔面板部署后才能生效。部署后用下面的地址检查真实内容类型和版本，而不是只看 HTTP 200：

- `GET https://sanyunbuddy.sycjlht.com/zh/enterprise/latest/latest.yml` 必须返回 YAML（不能是下载页 HTML）
- `GET https://sanyunbuddy.sycjlht.com/zh/enterprise/versions.json` 必须返回 JSON
- `GET https://sanyunbuddy.sycjlht.com/zh/enterprise/archive/1.0.1/latest.yml` 必须返回 YAML

未部署 nginx 前，这些路径会回落到下载页 HTML，electron-updater 会报解析错误。首次正式发布前还需要把 1.0.1 产物上传到 `releases/sanyunbuddy/latest` 和 `releases/sanyunbuddy/archive/1.0.1`，并生成只含 1.0.1 的 `versions.json`；不能把旧 1.3.1 索引复制过去。
