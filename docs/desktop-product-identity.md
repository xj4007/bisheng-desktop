# Desktop 产品身份配置

壳入口在读取用户数据、申请单例锁及启动 Host 之前，从应用安装目录的 package.json 读取身份。身份解析位于 [product-identity.ts](../src/main/shell/product-identity.ts)，不根据插件是否安装、包名、可执行路径或 electron-builder 的品牌字段猜测产品。

## 显式元数据契约

应用 package.json 顶层可声明以下完整对象（三云Buddy 当前配置）：

```json
{
  "dshDesktopIdentity": {
    "productName": "三云Buddy",
    "userDataDirectory": "sanyunbuddy",
    "developmentUserDataDirectory": "sanyunbuddy-dev",
    "protocolScheme": "sanyunbuddy",
    "legacyUserDataDirectory": "bisheng",
    "legacyDevelopmentUserDataDirectory": "bisheng-dev"
  }
}
```

对象缺省时保持原有 DSH 默认值：正式版应用名 DSH Desktop、userData 为 appData/dsh-desktop；未打包启动与顶层 dshDesktopChannel=development 的开发包使用 DSH Desktop Dev、appData/dsh-desktop-dev。显示名变更不会推导或改写数据目录。

`legacyUserDataDirectory` / `legacyDevelopmentUserDataDirectory` 可选，用于从旧产品目录一次性迁移：新目录不存在而旧目录存在时，启动前把旧目录重命名为新目录（同卷 rename，保留全部会话与设置）；重命名失败则本次继续使用旧目录路径，避免在空目录上启动导致“会话消失”。新目录已存在时不动旧目录。

对象存在时三个数据字段必填；`protocolScheme` 可选，缺省为 `dsh-desktop`。正式协议使用配置值，开发协议自动使用配置值加 `-dev` 后缀。目录必须是便于跨平台使用的单级目录名（英文字母或数字开头，其后可有字母、数字、点、下划线或短横线，最长 128 字符），不接受绝对路径、路径分隔符、末尾点及 Windows 保留设备名。协议名必须是小写、以字母开头的 URL scheme，不能自行带 `-dev` 后缀。显示名拒绝控制字符和路径分隔符。开发和正式目录不得相同（含大小写等价）；非法显式配置直接报错，不静默回退到另一份用户数据。读取元数据失败同样不回退。

开发时 DSH_DEV_PROFILE 可覆盖开发目录名，用于并行 worktree；不得与本产品正式目录相同。正式包忽略此覆盖。端口仍遵循原有 DSH_DEV_HARNESS_PORT / DSH_DEV_MOBILE_PORT 规则。

## 下游迁移要求

- 下游源码 package.json 顶层增加该对象，供未打包开发运行读取。
- 下游构建必须把同一对象保留在最终应用 package.json 顶层；若使用 electron-builder extraMetadata，则在 build.extraMetadata 中加入相同的 dshDesktopIdentity。仅设置 build.productName、build.appId 或 extraMetadata.productName 不再影响数据目录。
- 三云Buddy 自 2026-12 起使用 `sanyunbuddy` / `sanyunbuddy-dev`，并通过 `legacyUserDataDirectory` / `legacyDevelopmentUserDataDirectory` 兼容迁移旧 `bisheng` / `bisheng-dev` 目录。旧协议 scheme `bisheng` / `bisheng-dev` 仍注册为登录回调别名；新链接使用 `sanyunbuddy` / `sanyunbuddy-dev`。
- BISHENG_DEV_USER_DATA 不再读取。开发启动脚本应迁移为 DSH_DEV_PROFILE=<独立单级目录名>；原来指定绝对目录的脚本需要自行调整，不能直接照搬绝对路径。
- 下游当前声明 `productName=三云Buddy` 与完整 `dshDesktopIdentity`（含 legacy 旧目录字段），见仓库 `package.json`。

配置身份不会自动更改 electron-builder appId、图标、签名、发布地址或菜单业务文案；协议注册由产品构建配置与上游解析出的 `protocolScheme` 共同负责。也不改变插件安装作用域或 Safe Mode 的 Profile 语义。

## 验证范围

[身份行为测试](../test/shell/product-identity.test.ts)覆盖默认路径、显式旧路径、开发通道、通用隔离变量、品牌推测失效、改名不迁移目录、非法输入与目录冲突；[菜单接线测试](../test/shell/enterprise-menu.test.ts)检查壳使用解析结果。单元测试不能代替下游安装包升级验收：正式发布前需检查最终 package.json，并用隔离临时 appData 验证实际 Electron 的 userData、单例锁与 DSH_HOME，确认未创建错误产品目录。不得直接启动共享真实用户 Profile 来验收。
