import { app } from 'electron'

// Chromium 在 Windows 上用原生遮挡跟踪决定是否继续出帧。本机（云桌面/远程会话，
// 只有 Microsoft Basic Render Driver）实测：窗口在启动阶段被判为被遮挡后，页面
// 仍报告 visible/focused、定时器正常，但 requestAnimationFrame 完全停掉，把窗口
// 切回前台也不恢复，用户看到的是界面定格、点击无反应。关掉跟踪后同一窗口稳定
// 64 FPS。这是下游的规避，不是上游行为的修正。
// ponytail: 牺牲被遮挡窗口的省电，换掉偶发定格；上游修复后可删除。
if (process.platform === 'win32') {
  app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion')
}
