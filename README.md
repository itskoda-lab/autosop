<div align="center">
  <img src="./public/icons/icon-128.png" width="84" height="84" alt="AutoSOP Logo" />
  <h1>AutoSOP · 自动 SOP 成册</h1>
  <p><strong>一键录制网页操作自动生成图文 SOP 手册 · 内置截图前敏感信息打码 · 100% 本地零上传</strong></p>

  <p>
    <a href="./README.en.md">English</a> ·
    <a href="#核心功能">核心功能</a> ·
    <a href="#界面与效果展示">界面展示</a> ·
    <a href="#安装使用">安装使用</a> ·
    <a href="#本地开发与构建">本地开发</a>
  </p>

  <p>
    <img alt="Manifest V3" src="https://img.shields.io/badge/Chrome%20%2F%20Edge-Manifest%20V3-4f46e5" />
    <img alt="Privacy First" src="https://img.shields.io/badge/Privacy-100%25%20Local-10b981" />
    <img alt="i18n" src="https://img.shields.io/badge/i18n-%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87%20%7C%20English-0ea5e9" />
    <img alt="License" src="https://img.shields.io/badge/License-MIT-slate" />
  </p>
</div>

---

**AutoSOP** 是一款运行于 **Chrome / Microsoft Edge** 的开源本地操作手册（SOP）录制插件。开启录制后，每次点击都会自动生成带截图的编号步骤；并在截图前完成敏感信息本地模糊打码，零云端上传、无需注册账号、无任何统计遥测。

## 核心功能

- **一键自动成册**：捕获点击位置与元素语义（按钮 / 链接 / 输入框 / 标签页等），自动生成简洁的步骤标题，支持跨页跳转与多标签页续录，无步骤数量限制。
- **截图前实时无损打码**：基于 `TreeWalker` + `Range.getClientRects()` 在顶层 Shadow DOM 叠加高斯模糊或纯色遮罩，**不改动原网页 DOM 文本节点**（兼容 React / Vue）。内置 7 类敏感信息检测：
  - 邮箱地址
  - 中国手机号 / 国际格式电话
  - 18 位中国身份证号（含 GB 11643-1999 校验码验证）
  - 银行卡 / 信用卡号（含 Luhn 算法校验）
  - API Key / GitHub Token / AWS Key / JWT / Bearer Token / URL 参数密钥
  - RFC1918 内网 IP（`10.x` / `172.16-31.x` / `192.168.x`）
  - 密码框与敏感 `autocomplete` 输入框
- **手动点选打码 + 站点记忆**：悬浮控制条支持进入「点选打码」模式，悬停高亮任意元素、左键点击即打码并按域名记住（再次点击已打码区域即可取消），支持在弹窗与编辑器中集中管理。
- **本地 Studio 编辑器**：基于 **IndexedDB（Dexie）** 大容量离线存储。支持历史手册检索、步骤拖拽/上下移排序、标题与备注编辑、**显示网址 / 显示打码提示** 全局开关。
- **补充截图与点击选点**：支持在编辑器随时按 `Ctrl+V`（macOS 为 `Cmd+V`）粘贴系统截图（如 Windows「另存为」弹窗）或插入本地图片，并可在任意截图上**一键添加 / 拖动重定位 / 移除**步骤编号点击标记。
- **非破坏性 Canvas 标注与裁剪**：支持涂黑、马赛克、高亮框、箭头、自由裁剪与 **Smart Zoom（1.5x / 2x 点击聚焦裁剪）**，支持撤销且不覆盖原始截图。
- **多格式离线导出**：
  - **Markdown**（`.zip` 含 `guide.md` + `images/`，或单文件内联 Base64）
  - **离线单文件 HTML**（可点击超链接，双击即看，XSS 安全转义）
  - **Word (`.docx`)**（A4 宽边距排版、超链接、页码页脚、单步原子防跨页拆分）
  - **打印级矢量 PDF**（保留色彩与超链接，单步防跨页拆分）
- **双语国际化（i18n）**：完整支持 **简体中文** 与 **English**，首次启动自动跟随浏览器语言，支持一键切换并实时联动弹窗、编辑器、悬浮条与导出文档。

---

## 界面与效果展示

### 1. 网页录制与实时敏感信息打码

开启录制后，敏感信息在网页上即时模糊遮挡，右下角悬浮条（支持拖拽，截图时自动隐藏）实时显示已录步数与打码数量。

![网页实时打码与悬浮控制条](./docs/screenshots/demo-redaction.png)

### 2. 本地 Studio 编辑器与多格式导出

轻量空心定位环 + 右上角小号编号角标，不遮挡按钮文字；顶部提供全局「显示网址 / 显示打码提示」开关与 5 种离线导出入口。

![AutoSOP 本地编辑器](./docs/screenshots/studio-zh.png)

### 3. 双语弹窗界面（简体中文 / English）

<table>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/screenshots/popup-zh.png" alt="简体中文弹窗" /><br />
      <sub>简体中文</sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/screenshots/popup-en.png" alt="English Popup" /><br />
      <sub>English</sub>
    </td>
  </tr>
</table>

---

## 安装使用

### 方式一：直接加载构建包（推荐）

1. 从本仓库 **Releases** 页面下载最新的 `AutoSOP-v0.1.0.zip` 并解压（或在本地执行 `npm run build` 生成 `dist/` 目录）。
2. 打开 Chrome 访问 `chrome://extensions`（Edge 访问 `edge://extensions`）。
3. 开启右上角 **「开发者模式」**。
4. 点击 **「加载已解压的扩展程序」**，选择解压后的 `dist` 文件夹即可使用。

> 如需直接录制本地双击打开的 `file://` 测试页，请在扩展详情页开启 **「允许访问文件网址」**。

### 隐私与数据说明

- **100% 本地运行**：所有截图、步骤文本、站点打码记忆与语言偏好仅存储在浏览器本地的 `IndexedDB` 与 `chrome.storage.local` 中。
- **零云端依赖**：无登录、无服务器、无埋点统计、无远程字体/脚本请求。
- **跨平台支持**：构建产物为纯 Web 标准扩展包，**Windows / macOS** 的 Chrome 与 Edge 均通用（macOS 快捷键提示自动适配为 `Cmd+V` / `Cmd+Z`）。

---

## 本地开发与构建

环境要求：**Node.js >= 20**、**npm**

```bash
# 安装依赖
npm install

# 生成扩展图标 PNG
npm run generate-icons

# 类型检查
npm run typecheck

# 运行单元测试（Vitest）
npm test

# 生产构建（输出至 dist/）
npm run build
```

### 目录结构

```text
├── public/
│   ├── manifest.json            # Chrome / Edge MV3 清单
│   ├── _locales/                # 标准扩展多语言清单（zh_CN / en）
│   └── icons/                   # 16/32/48/128 PNG 图标
├── src/
│   ├── types/                   # 共享类型与跨上下文消息协议
│   ├── background/              # Service Worker（录制状态机、截图队列、跨标签页接管）
│   ├── content/                 # 内容脚本、Shadow DOM 悬浮条、交互式点选打码器
│   ├── core/
│   │   ├── i18n/                # 双语词典、单复数插值与 React Hook
│   │   ├── redaction/           # 7 类检测器、文本/URL 脱敏、无损 Shadow DOM 遮罩引擎
│   │   ├── capture/             # 元素语义描述、Canvas 标注合成与 Smart Zoom 裁剪
│   │   ├── storage/             # Dexie IndexedDB 与 chrome.storage.local 封装
│   │   └── exporters/           # Markdown / HTML / Word (.docx) / PDF 导出器
│   ├── popup/                   # 扩展弹窗界面
│   └── studio/                  # 本地编辑器、标注弹窗与站点记忆管理弹窗
├── demo/test-page.html          # 本地脱敏效果测试沙盒页（全部为虚构数据）
├── tests/                       # Vitest 单元测试
└── scripts/                     # 图标生成与三段式 Vite 构建脚本
```

---

## 技术栈与开源合规

- **核心技术**：TypeScript · React 19 · Tailwind CSS v4 · Vite 6 · Manifest V3 · Dexie.js · JSZip · `docx` · Vitest
- **字体与图标**：界面与导出模板仅使用开源免费字体回退栈（`Noto Sans SC` / `Source Han Sans SC` / `Inter` / `system-ui`），图标全部来自 `lucide-react`（ISC 协议）。

## License

[MIT](./LICENSE)
