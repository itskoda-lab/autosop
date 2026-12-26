# AutoSOP 隐私政策 / Privacy Policy

**最后更新 / Last Updated:** 2026-12-26

AutoSOP（自动 SOP 成册 / Auto SOP Builder）是一款 **100% 本地运行** 的浏览器扩展。我们不运营任何后端服务器，也不收集、传输、出售或共享您的任何数据。

AutoSOP is a **100% local-first** browser extension. We do not operate any backend server and do not collect, transmit, sell, or share any of your data.

---

## 中文说明

### 1. 数据收集与上传
- **零数据上传**：AutoSOP 不会将您的网页内容、截图、步骤标题、网址、站点打码规则或任何个人信息上传至任何云端或第三方服务器。
- **零账号与零统计**：无需注册登录，不包含任何埋点统计、广告或分析 SDK。

### 2. 本地存储的数据
以下数据仅保存在您**本机浏览器**的 `IndexedDB` 与 `chrome.storage.local` 中，您可随时在插件内删除或通过卸载扩展彻底清除：
- 您主动录制的操作步骤截图、标题、说明与可选的页面 URL；
- 您配置的自动打码开关、遮罩样式与识别类别；
- 您主动通过「点选打码」添加的域名与 CSS 选择器记忆；
- 您选择的界面语言偏好（简体中文 / English）及导出显示选项。

### 3. 权限用途说明
- `activeTab` / `tabs` / `<all_urls>`：仅在您**主动点击「开始录制」**后，用于捕获当前活动标签页的点击操作、在截图前绘制本地打码遮罩、调用 `captureVisibleTab` 生成可视区域截图，以及在同窗口页面/标签页跳转时自动延续录制。
- `scripting`：当您在安装前已打开的标签页上开始录制时，用于按需注入录制脚本。
- `storage`：用于在本地保存录制状态、打码规则、站点打码记忆、显示选项与语言偏好。

### 4. 联系方式
如有任何疑问或反馈，请在 GitHub 仓库提交 Issue：https://github.com/itskoda-lab/autosop/issues

---

## English

### 1. Data Collection & Transmission
- **Zero Cloud Uploads**: AutoSOP never sends your webpages, screenshots, step titles, URLs, site blur rules, or personal information to any remote or third-party server.
- **No Accounts or Telemetry**: No sign-up is required, and no analytics, tracking, or advertising SDKs are included.

### 2. Locally Stored Data
All data stays exclusively on your device inside browser `IndexedDB` and `chrome.storage.local`, and can be deleted anytime inside the extension or by uninstalling it:
- Screenshots, titles, notes, and optional page URLs from guides you explicitly record;
- Auto-redaction category toggles and mask style preferences;
- Per-domain CSS selectors you explicitly add via Pick Blur;
- Language preference (`zh-CN` / `en`) and global export display options.

### 3. Permission Justification
- `activeTab` / `tabs` / `<all_urls>`: Used solely when you **explicitly start recording** to detect clicks, render local non-destructive redaction overlays before capture, take visible-tab screenshots via `captureVisibleTab`, and continue recording seamlessly across navigations or new tabs.
- `scripting`: Injects the content script on demand into already-open tabs when recording begins.
- `storage`: Saves recording state, redaction rules, site blur memory, display toggles, and locale locally.

### 4. Contact
For questions or feedback, please open an issue at: https://github.com/itskoda-lab/autosop/issues
