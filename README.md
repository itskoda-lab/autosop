<div align="center">
  <img src="./public/icons/icon-128.png" width="84" height="84" alt="AutoSOP Logo" />
  <h1>AutoSOP · 自动 SOP 成册</h1>
  <p><strong>在网页里正常点几下，自动生成带截图和步骤说明的操作手册</strong></p>
  <p>告别「截图 → 贴图 → 画框标序号 → 写文字 → 排版」的多软件反复切换</p>

  <p>
    <a href="./README.en.md">English</a> ·
    <a href="#使用只需-3-步">3 步上手</a> ·
    <a href="#功能亮点">功能亮点</a> ·
    <a href="#安装使用">安装使用</a>
  </p>

  <p>
    <a href="https://chromewebstore.google.com/detail/autosop-auto-sop-builder/obccolbnmplojolanlnfakjbgpkaepep"><img alt="Chrome Web Store" src="https://img.shields.io/badge/Chrome%20Web%20Store-Available-4285F4?logo=googlechrome&logoColor=white" /></a>
    <a href="https://microsoftedge.microsoft.com/addons/detail/demllcllhcdnjeiinhfpbemcfjhhceml"><img alt="Microsoft Edge Add-ons" src="https://img.shields.io/badge/Edge%20Add--ons-Available-0078D7?logo=microsoftedge&logoColor=white" /></a>
    <img alt="Offline First" src="https://img.shields.io/badge/Data-Local%20Only-10b981" />
    <img alt="i18n" src="https://img.shields.io/badge/i18n-%E7%AE%80%E4%BD%93%E4%B8%AD%E6%96%87%20%7C%20English-0ea5e9" />
    <img alt="License" src="https://img.shields.io/badge/License-MIT-slate" />
  </p>

  <br />
  <img src="./docs/screenshots/demo-zh.gif" width="820" alt="AutoSOP 实操演示：点几下自动生成 10 步图文操作手册" />
</div>

---

## 解决什么痛点？

以前做一份网页操作教程 / SOP，通常要在**截图工具 → 图片标注工具 → Word / 飞书 / Markdown** 之间来回切换：每操作一步就要截一次图、画一个红圈、写序号、敲标题，非常耗时。

用 **AutoSOP** 后：**你只需要照常在网页上把流程走一遍**，每点一下都会自动截图、自动标出点击位置编号、自动识别按钮/链接名字生成步骤标题；录完直接导出成 **Word、PDF、Markdown 或离线 HTML**。

## 使用只需 3 步

### 第 1 步：开始录制

点击浏览器右上角 AutoSOP 图标，点击 **「开始录制操作手册」**（按需开关自动打码或切换语言）。

<p align="center">
  <img src="./docs/screenshots/popup-zh.png" width="380" alt="第 1 步：点击开始录制操作手册" />
</p>

### 第 2 步：正常操作网页

像平时一样点击按钮、链接、切换标签页（支持跨页和新标签页跳转，无需手动截图；右下角悬浮条可随时暂停、点选打码或手动补截）。

![第 2 步：正常操作网页并自动记录步骤](./docs/screenshots/demo-redaction.png)

### 第 3 步：完成并一键导出

点击悬浮条 **「完成」** → 在自动打开的编辑器里微调步骤标题、补充备注或标注 → 一键导出为 **Word (`.docx`) / PDF / Markdown / 离线 HTML**。

![第 3 步：在本地编辑器中微调并导出手册](./docs/screenshots/studio-zh.png)

---

## 功能亮点

### 核心体验：把「做手册」压缩到几秒钟
- **点击即成步**：自动截取当前画面，识别按钮/链接/输入框语义并生成中文或英文步骤标题（无步数付费限制）。
- **自动编号与轻量标记**：用尽量不遮挡按钮文字的空心定位环 + 右上角小号数字角标标记点击位置，清晰标注操作点。
- **站内编辑与排版**：
  - 拖拽或上下移调整步骤顺序，随时修改标题和补充说明；
  - 全局一键开关 **「显示网址」** 与 **「显示打码提示」**；
  - 遇到「另存为」等系统弹窗，随时在编辑器按 `Ctrl+V`（macOS 为 `Cmd+V`）粘贴截图或插入本地图片，还能**一键补加 / 拖动调整点击选点**。
- **多格式一键导出（直接可发给别人）**：
  - **Word (`.docx`)**：A4 宽边距排版、超链接、页码页脚、每个步骤自动防跨页拆分；
  - **PDF**：矢量清晰、保留色彩与可点击超链接、步骤不跨页；
  - **Markdown**：`.zip`（含 `guide.md` + 图片文件夹）或单文件内联版，方便贴入 Notion / 飞书 / 语雀；
  - **离线 HTML**：单文件发给别人，双击浏览器即可离线打开阅读。
- **内置常用标注工具**：无需再开画图软件，编辑器内直接提供涂黑、马赛克、高亮框、箭头、自由裁剪与 **Smart Zoom（1.5x / 2x 点击聚焦）**，非破坏性编辑可随时撤销。

### 锦上添花：隐私保护与双语支持
- **截图前自动打码**：录制时自动识别并模糊常见邮箱、手机号、身份证号、银行卡号、API 密钥/Token、内网 IP 与密码框（不改动原网页结构，导出前建议人工复核）；也支持**「点选打码」**指哪打哪（再点一次即可取消）并按站点记忆。
- **本地运行、不上传云端**：所有截图与手册仅保存在本机浏览器中，不用注册账号、无云端上传、无统计遥测。
- **中英文双语界面**：自动跟随浏览器语言，弹窗、编辑器、悬浮条与导出文档均支持一键切换 **简体中文 / English**。

<p align="center">
  <img src="./docs/screenshots/popup-en.png" width="340" alt="English UI Preview" /><br />
  <sub>English 界面预览</sub>
</p>

---

## 与常见同类工具对比

| 特性 | **AutoSOP（开源免费）** | 部分常见云端 SOP 工具 |
| :--- | :---: | :---: |
| **价格与步数限制** | **当前版本免费、无步数付费限制** | 高级导出与团队功能通常需付费订阅 |
| **数据隐私** | **本地保存，不上传云端** | 默认上传截图与步骤至云端服务器 |
| **账号注册** | **无需注册、即装即用** | 必须注册并登录账号 |
| **导出 Word / PDF / MD / HTML** | **全部免费离线导出** | Word / 自定义 PDF 多为付费功能 |
| **截图前自动打码 + 点选打码** | **内置免费、按站点记忆** | 多为付费或仅支持截图后手动涂抹 |
| **中英文双语界面** | **原生简体中文 / English** | 以英文界面为主 |

---

## 安装使用

### 方式一：应用商店一键安装（推荐）

AutoSOP 已正式上架 **Chrome Web Store** 与 **Microsoft Edge Add-ons**，免费即装即用、自动更新：

- **[前往 Chrome Web Store 一键安装 →](https://chromewebstore.google.com/detail/autosop-auto-sop-builder/obccolbnmplojolanlnfakjbgpkaepep)**
- **[前往 Microsoft Edge Add-ons 一键安装 →](https://microsoftedge.microsoft.com/addons/detail/demllcllhcdnjeiinhfpbemcfjhhceml)**

<details>
<summary><b>方式二：离线 ZIP 手动安装</b>（适合无法访问商店的环境）</summary>

1. 前往本仓库 **[Releases](https://github.com/itskoda-lab/autosop/releases/latest)** 下载 **`AutoSOP-v0.1.1.zip`** 并解压得到 `dist` 文件夹。
2. 打开 Chrome 访问 `chrome://extensions`（Edge 访问 `edge://extensions`）。
3. 开启右上角 **「开发者模式」**。
4. 点击 **「加载已解压的扩展程序」**，选择解压后的 `dist` 文件夹即可使用。

</details>

> **Windows / macOS 通用**（macOS 下快捷键提示自动适配为 `Cmd+V` / `Cmd+Z`）。如需录制双击打开的本地 `file://` 网页，请在扩展详情页开启 **「允许访问文件网址」**。

---

<details>
<summary><b>开发者选项：本地开发与构建</b>（普通用户无需展开）</summary>

环境要求：**Node.js >= 20**、**npm**

```bash
npm install
npm run typecheck
npm test
npm run build   # 输出至 dist/
```

技术栈：TypeScript · React 19 · Tailwind CSS v4 · Vite 6 · Manifest V3 · Dexie.js · JSZip · `docx` · Vitest

</details>

## License

[MIT](./LICENSE)
