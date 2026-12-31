import type { Locale, RedactionCategory } from '../../types';

export const SUPPORTED_LOCALES: Array<{ code: Locale; label: string }> = [
  { code: 'zh-CN', label: '简体中文' },
  { code: 'en', label: 'English' },
];

const ZH_CN = {
  // 品牌与通用
  'brand.subtitle': '自动 SOP 成册',
  'brand.localBadge': '本地运行 · 不上传',
  'brand.editorTitle': 'AutoSOP 编辑器',
  'brand.editorSubtitle': '自动 SOP 成册 · 纯本地存储',
  'brand.popupDocTitle': 'AutoSOP - 自动 SOP 成册',
  'brand.studioDocTitle': 'AutoSOP 本地编辑器',
  'common.cancel': '取消',
  'common.close': '关闭',
  'common.save': '保存修改',
  'common.remove': '移除',
  'common.language': '语言',

  // 敏感信息类别
  'cat.email': '邮箱地址',
  'cat.phone': '手机号/电话',
  'cat.idCard': '身份证号',
  'cat.bankCard': '银行卡号',
  'cat.secret': 'API 密钥/Token',
  'cat.internalIp': '内网 IP',
  'cat.password': '密码框',

  // 文本脱敏标签
  'sanitize.tag': '[已脱敏:{category}]',

  // 自动生成步骤标题
  'step.clickPage': '点击页面',
  'step.buttonFallback': '按钮',
  'step.passwordFallback': '密码',
  'step.clickButton': '点击「{label}」按钮',
  'step.clickButtonGeneric': '点击按钮',
  'step.clickLink': '点击「{label}」链接',
  'step.clickLinkGeneric': '点击链接',
  'step.inputField': '在「{label}」输入框中操作',
  'step.inputFieldGeneric': '点击输入框',
  'step.passwordField': '在「{label}」密码框中输入',
  'step.passwordFieldGeneric': '在密码框中输入',
  'step.textarea': '在「{label}」文本框中输入',
  'step.textareaGeneric': '点击文本框',
  'step.checkbox': '切换「{label}」选项',
  'step.checkboxGeneric': '切换选项',
  'step.select': '选择「{label}」下拉框',
  'step.selectGeneric': '打开下拉选择框',
  'step.tab': '切换到「{label}」标签页',
  'step.tabGeneric': '切换标签页',
  'step.menuItem': '选择菜单「{label}」',
  'step.menuItemGeneric': '点击菜单项',
  'step.clickTarget': '点击「{label}」',
  'step.clickArea': '点击页面区域',
  'step.manualCapture': '手动截取当前页面',
  'step.untitledPage': '未命名页面',
  'step.untitledGuide': '未命名操作手册',
  'step.defaultStepTitle': '步骤 {num}',

  // 悬浮录制控制条
  'toolbar.ariaLabel': 'AutoSOP 录制控制条',
  'toolbar.gripTitle': '按住拖动控制条',
  'toolbar.stepCount': '已录 {count} 步',
  'toolbar.pausedCount': '已暂停 · {count} 步',
  'toolbar.redactionCount': '打码 {count} 处',
  'toolbar.redactionOff': '打码已关闭',
  'toolbar.hideMasks': '隐藏打码',
  'toolbar.showMasks': '开启打码',
  'toolbar.pickBlur': '点选打码',
  'toolbar.pickBlurWithCount': '点选打码({count})',
  'toolbar.exitPick': '退出点选',
  'toolbar.pickBlurTitle': '点选页面元素并按域名记住打码规则',
  'toolbar.manualSnap': '手动截图',
  'toolbar.pause': '暂停',
  'toolbar.resume': '继续',
  'toolbar.done': '完成',
  'toolbar.toastCaptured': '已捕获第 {num} 步',
  'toolbar.toastPicked': '已添加并记忆该元素打码（再点一次可撤销）',
  'toolbar.toastUnpicked': '已取消该元素打码',

  // 点选打码遮罩
  'picker.banner': '点选打码模式：左键点击元素添加/取消打码（再次点击已打码区域即可撤销 · 右键或 ESC 退出）',
  'picker.labelAdd': '点击打码: {target}',
  'picker.labelRemove': '点击取消打码: {target}',

  // 后台消息与错误
  'bg.noResponse': '后台服务未响应',
  'bg.noActiveTab': '未找到当前活动标签页。',
  'bg.restrictedUrl': '浏览器内置页面或商店页面不支持录制，请切换到普通网页后再试。',
  'bg.filePermissionError':
    '无法注入本地文件页面。请在扩展详情页开启「允许访问文件网址」，或使用本地 HTTP 服务打开测试页。',
  'bg.injectFailed': '无法注入当前页面，请刷新网页后重试。',
  'bg.newGuide': '新操作手册',
  'bg.notRecording': '当前未处于录制状态。',
  'bg.noWindow': '无法定位录制窗口。',
  'bg.unknownMessage': '未知消息类型',

  // 弹窗 Popup
  'popup.loading': '正在加载状态…',
  'popup.startError': '启动录制失败',
  'popup.starting': '正在启动录制…',
  'popup.startRecording': '开始录制操作手册',
  'popup.statusPaused': '录制已暂停',
  'popup.statusRecording': '正在录制操作',
  'popup.stepCount': '已录 {count} 步',
  'popup.pause': '暂停录制',
  'popup.resume': '继续录制',
  'popup.masksOn': '打码已开启',
  'popup.masksOff': '打码已关闭',
  'popup.stopAndEdit': '完成并打开编辑器',
  'popup.autoRedactTitle': '截图前自动打码',
  'popup.autoRedactDesc': '实时模糊常见敏感信息，导出前建议人工复核',
  'popup.maskStyle': '遮罩样式',
  'popup.styleBlur': '高斯模糊',
  'popup.styleSolid': '纯色遮挡',
  'popup.rulesTitle': '敏感信息识别规则',
  'popup.rulesEnabled': '已启用 {enabled}/{total} 项',
  'popup.siteMemoryTitle': '本站打码记忆（{count} 项）',
  'popup.clearSite': '清空本站',
  'popup.openStudio': '打开本地编辑器（历史手册）',

  // 编辑器侧边栏
  'sidebar.searchPlaceholder': '搜索手册标题或网址…',
  'sidebar.emptyGuides': '暂无录制记录。\n点击浏览器右上角插件图标开始录制。',
  'sidebar.noMatches': '未找到匹配的手册。',
  'sidebar.stepCount': '{count} 步',
  'sidebar.deleteGuideTitle': '删除此手册',
  'sidebar.deleteGuideConfirm': '确定要永久删除操作手册「{title}」吗？此操作无法撤销。',
  'sidebar.siteMemoryBtn': '站点打码记忆管理',
  'time.justNow': '刚刚',
  'time.minutesAgo': '{count} 分钟前',
  'time.hoursAgo': '{count} 小时前',

  // 编辑器主区域
  'studio.loading': '正在读取本地手册库…',
  'studio.emptyTitle': '还没有录制的操作手册',
  'studio.emptyDesc':
    '打开任意网页，点击浏览器右上角的 AutoSOP 图标并选择「开始录制操作手册」，每次点击都会自动记录步骤并保存到此处。',
  'studio.totalSteps': '共 {count} 个步骤',
  'studio.showUrl': '显示网址',
  'studio.showRedaction': '显示打码提示',
  'studio.titlePlaceholder': '输入操作手册标题…',
  'studio.descPlaceholder': '可选：填写本手册的适用场景、前置条件或简介…',
  'studio.startUrl': '起始页面：{url}',
  'studio.noSteps': '当前手册暂无步骤截图。',
  'studio.pasteImageBtn': '粘贴截图 ({mod}+V)',
  'studio.insertImageBtn': '插入本地截图',
  'studio.insertBelowBtn': '在下方插入截图',
  'studio.pastedStepTitle': '粘贴的截图步骤',
  'studio.uploadedStepTitle': '插入的截图：{name}',
  'studio.toastInsertedStep': '已插入第 {num} 步截图',
  'studio.toastNoClipboardImage': '剪贴板中未检测到图片，请先截图后按 {mod}+V',
  'studio.toastPasteHint': '请直接按 {mod}+V 粘贴剪贴板中的截图',
  'studio.pasteTip': '支持随时按 {mod}+V 粘贴系统截图（如「另存为」弹窗）',
  'studio.toastDeletedGuide': '已删除操作手册',
  'studio.toastDeletedStep': '已删除该步骤',
  'studio.toastSavedAnnotation': '已保存标注与裁剪',
  'studio.toastMarkerPlaced': '已设置第 {num} 步点击选点',

  // 步骤卡片
  'card.dragTitle': '拖拽调整步骤顺序',
  'card.titlePlaceholder': '请输入步骤标题…',
  'card.descPlaceholder': '可选：补充说明、注意事项或提示…',
  'card.redactedBadge': '已自动打码 {count} 处',
  'card.annotatedBadge': '已标注 {count} 处',
  'card.croppedBadge': '已裁剪',
  'card.annotateBtn': '标注/裁剪',
  'card.annotateTitle': '涂黑、马赛克、高亮框、箭头或裁剪聚焦',
  'card.clickMarker': '点击标记',
  'card.hideMarkerTitle': '隐藏点击标记圆点',
  'card.showMarkerTitle': '显示点击标记圆点',
  'card.addMarkerBtn': '添加选点',
  'card.addMarkerTitle': '在截图上点选一个位置添加步骤编号标记',
  'card.cancelPickMarker': '取消选点',
  'card.pickMarkerBanner': '请在下方截图上点击要标记的位置（点击「取消选点」或按 ESC 退出）',
  'card.moveUp': '上移',
  'card.moveDown': '下移',
  'card.deleteStep': '删除步骤',
  'card.deleteStepConfirm': '确定要删除第 {num} 步吗？',
  'card.loadingShot': '正在加载截图…',
  'card.imgAlt': '步骤 {num}: {title}',

  // 导出按钮与提示
  'export.mdZip': 'Markdown (.zip)',
  'export.mdSingle': 'Markdown (单文件)',
  'export.html': '离线 HTML',
  'export.docx': 'Word (.docx)',
  'export.pdf': '导出 PDF',
  'export.toastMdZip': '已导出 Markdown 压缩包（含 guide.md 与 images/）',
  'export.toastMdSingle': '已导出单文件 Markdown（内联图片）',
  'export.toastHtml': '已导出离线单文件 HTML',
  'export.toastDocx': '已导出 Word (.docx) 文档',
  'export.toastPdf': '已调起打印窗口，在「目标打印机」选择「另存为 PDF」即可保存',
  'export.toastError': '导出失败：{error}',

  // 导出文档正文
  'doc.pageTitleSuffix': 'AutoSOP 操作手册',
  'doc.summaryMd': '共 {count} 步 · 更新于 {time} · 由 AutoSOP 本地生成',
  'doc.summarySteps': '共 {count} 个步骤',
  'doc.summaryUpdated': '更新时间：{time}',
  'doc.startUrlLabel': '起始页面：',
  'doc.pageUrlLabel': '页面：',
  'doc.stepBadge': '步骤 {num}',
  'doc.redactedCount': '已自动打码 {count} 处',
  'doc.footer': '由 AutoSOP 本地离线生成 · 不上传云端',
  'doc.docxFooterPrefix': 'AutoSOP 本地离线生成  ·  第 ',
  'doc.docxFooterMid': ' 页 / 共 ',
  'doc.docxFooterSuffix': ' 页',

  // Canvas 标注器
  'annotator.title': '步骤 {num} 标注与裁剪',
  'annotator.blackout': '涂黑',
  'annotator.mosaic': '马赛克',
  'annotator.highlight': '高亮框',
  'annotator.arrow': '箭头',
  'annotator.crop': '自由裁剪',
  'annotator.marker': '点击选点',
  'annotator.clearMarker': '移除选点',
  'annotator.colorTitle': '切换颜色 {color}',
  'annotator.zoom15': '1.5x 聚焦',
  'annotator.zoom20': '2x 聚焦',
  'annotator.resetCrop': '还原全图',
  'annotator.undo': '撤销',
  'annotator.undoTitle': '撤销 ({mod}+Z)',
  'annotator.clearAll': '清空标注',
  'annotator.loading': '正在加载截图画布…',
  'annotator.hint':
    '非破坏性编辑：标注与裁剪不会覆盖原始截图，可随时回来修改或还原（共 {count} 处标注',
  'annotator.hintCropped': ' · 已设置裁剪区域',
  'annotator.hintEnd': '）',

  // 站点打码记忆弹窗
  'siteMemory.title': '站点打码记忆管理',
  'siteMemory.subtitle': '在网页录制时点选添加的元素会自动按域名保存，下次访问自动打码',
  'siteMemory.loading': '正在加载站点记忆…',
  'siteMemory.emptyLine1': '暂无站点打码记忆。',
  'siteMemory.emptyLine2': '录制网页时点击悬浮条上的「点选打码」即可添加。',
  'siteMemory.count': '{count} 项',
  'siteMemory.clearHost': '清空本站',
  'siteMemory.clearHostConfirm': '确定要清空站点「{host}」的全部打码记忆吗？',
  'siteMemory.removeRuleTitle': '移除此规则',

  // 内部错误提示
  'err.readImage': '读取图片失败',
  'err.decodeImage': '无法解码步骤截图',
  'err.exportCanvas': '导出画布失败',
  'err.convertPng': '转换为 PNG 失败',
  'err.timeout': '请求超时',
  'err.noResponse': '无响应',
} as const;

export type MessageKey = keyof typeof ZH_CN;

const EN: Record<MessageKey, string> = {
  // Brand & common
  'brand.subtitle': 'Auto SOP Builder',
  'brand.localBadge': 'Local · No Upload',
  'brand.editorTitle': 'AutoSOP Studio',
  'brand.editorSubtitle': 'Auto SOP · Local Only',
  'brand.popupDocTitle': 'AutoSOP - Auto SOP Builder',
  'brand.studioDocTitle': 'AutoSOP Studio',
  'common.cancel': 'Cancel',
  'common.close': 'Close',
  'common.save': 'Save Changes',
  'common.remove': 'Remove',
  'common.language': 'Language',

  // Redaction categories
  'cat.email': 'Email',
  'cat.phone': 'Phone',
  'cat.idCard': 'National ID',
  'cat.bankCard': 'Card Number',
  'cat.secret': 'API Key / Token',
  'cat.internalIp': 'Internal IP',
  'cat.password': 'Password',

  // Text sanitizer tag
  'sanitize.tag': '[REDACTED:{category}]',

  // Auto-generated step titles
  'step.clickPage': 'Click on page',
  'step.buttonFallback': 'Button',
  'step.passwordFallback': 'password',
  'step.clickButton': 'Click "{label}" button',
  'step.clickButtonGeneric': 'Click button',
  'step.clickLink': 'Click "{label}" link',
  'step.clickLinkGeneric': 'Click link',
  'step.inputField': 'Interact with "{label}" input',
  'step.inputFieldGeneric': 'Click input field',
  'step.passwordField': 'Enter text in "{label}" password field',
  'step.passwordFieldGeneric': 'Enter text in password field',
  'step.textarea': 'Enter text in "{label}" text area',
  'step.textareaGeneric': 'Click text area',
  'step.checkbox': 'Toggle "{label}" option',
  'step.checkboxGeneric': 'Toggle option',
  'step.select': 'Select from "{label}" dropdown',
  'step.selectGeneric': 'Open dropdown menu',
  'step.tab': 'Switch to "{label}" tab',
  'step.tabGeneric': 'Switch tab',
  'step.menuItem': 'Select menu item "{label}"',
  'step.menuItemGeneric': 'Click menu item',
  'step.clickTarget': 'Click "{label}"',
  'step.clickArea': 'Click page area',
  'step.manualCapture': 'Manual page capture',
  'step.untitledPage': 'Untitled Page',
  'step.untitledGuide': 'Untitled Guide',
  'step.defaultStepTitle': 'Step {num}',

  // Floating toolbar
  'toolbar.ariaLabel': 'AutoSOP Recording Toolbar',
  'toolbar.gripTitle': 'Drag toolbar',
  'toolbar.stepCount': '{count} {{count|step|steps}}',
  'toolbar.pausedCount': 'Paused · {count}',
  'toolbar.redactionCount': '{count} masked',
  'toolbar.redactionOff': 'Masks Off',
  'toolbar.hideMasks': 'Hide Masks',
  'toolbar.showMasks': 'Show Masks',
  'toolbar.pickBlur': 'Pick Blur',
  'toolbar.pickBlurWithCount': 'Pick Blur({count})',
  'toolbar.exitPick': 'Exit Pick',
  'toolbar.pickBlurTitle': 'Click page elements to remember blur rules per domain',
  'toolbar.manualSnap': 'Snap',
  'toolbar.pause': 'Pause',
  'toolbar.resume': 'Resume',
  'toolbar.done': 'Done',
  'toolbar.toastCaptured': 'Captured step {num}',
  'toolbar.toastPicked': 'Element masked & saved (click again to undo)',
  'toolbar.toastUnpicked': 'Element mask removed',

  // Element picker
  'picker.banner': 'Pick Blur mode: click any element to blur/unblur (right-click or ESC to exit)',
  'picker.labelAdd': 'Blur: {target}',
  'picker.labelRemove': 'Unblur: {target}',

  // Background messages & errors
  'bg.noResponse': 'Background service did not respond',
  'bg.noActiveTab': 'No active tab found.',
  'bg.restrictedUrl':
    'Browser internal pages and extension stores cannot be recorded. Switch to a regular webpage.',
  'bg.filePermissionError':
    'Cannot inject into local file URL. Enable "Allow access to file URLs" in extension details, or serve via local HTTP.',
  'bg.injectFailed': 'Failed to inject script into this page. Refresh and try again.',
  'bg.newGuide': 'New Guide',
  'bg.notRecording': 'Recording is not active.',
  'bg.noWindow': 'Unable to locate recording window.',
  'bg.unknownMessage': 'Unknown message type',

  // Popup
  'popup.loading': 'Loading status…',
  'popup.startError': 'Failed to start recording',
  'popup.starting': 'Starting…',
  'popup.startRecording': 'Start Recording Guide',
  'popup.statusPaused': 'Recording Paused',
  'popup.statusRecording': 'Recording Actions',
  'popup.stepCount': '{count} {{count|step|steps}}',
  'popup.pause': 'Pause',
  'popup.resume': 'Resume',
  'popup.masksOn': 'Masks On',
  'popup.masksOff': 'Masks Off',
  'popup.stopAndEdit': 'Finish & Open Studio',
  'popup.autoRedactTitle': 'Auto-redact before capture',
  'popup.autoRedactDesc': 'Blurs common sensitive data live; please review before sharing',
  'popup.maskStyle': 'Mask Style',
  'popup.styleBlur': 'Blur',
  'popup.styleSolid': 'Solid',
  'popup.rulesTitle': 'Redaction Rules',
  'popup.rulesEnabled': '{enabled}/{total} active',
  'popup.siteMemoryTitle': 'Site Blur Memory ({count})',
  'popup.clearSite': 'Clear Site',
  'popup.openStudio': 'Open Local Studio (History)',

  // Sidebar
  'sidebar.searchPlaceholder': 'Search guide title or URL…',
  'sidebar.emptyGuides':
    'No recorded guides yet.\nClick the extension icon to start recording.',
  'sidebar.noMatches': 'No matching guides found.',
  'sidebar.stepCount': '{count} {{count|step|steps}}',
  'sidebar.deleteGuideTitle': 'Delete guide',
  'sidebar.deleteGuideConfirm':
    'Permanently delete guide "{title}"? This action cannot be undone.',
  'sidebar.siteMemoryBtn': 'Site Blur Memory',
  'time.justNow': 'Just now',
  'time.minutesAgo': '{count}m ago',
  'time.hoursAgo': '{count}h ago',

  // Studio main
  'studio.loading': 'Loading local library…',
  'studio.emptyTitle': 'No Guides Yet',
  'studio.emptyDesc':
    'Open any webpage, click the AutoSOP icon in your toolbar, and choose "Start Recording Guide". Every click will be captured and stored locally here.',
  'studio.totalSteps': '{count} {{count|step|steps}}',
  'studio.showUrl': 'Show URLs',
  'studio.showRedaction': 'Show Redaction Note',
  'studio.titlePlaceholder': 'Enter guide title…',
  'studio.descPlaceholder': 'Optional: add scope, prerequisites, or summary…',
  'studio.startUrl': 'Start URL: {url}',
  'studio.noSteps': 'This guide has no captured steps yet.',
  'studio.pasteImageBtn': 'Paste Image ({mod}+V)',
  'studio.insertImageBtn': 'Insert Image',
  'studio.insertBelowBtn': 'Insert image below',
  'studio.pastedStepTitle': 'Pasted screenshot',
  'studio.uploadedStepTitle': 'Inserted screenshot: {name}',
  'studio.toastInsertedStep': 'Inserted screenshot as step {num}',
  'studio.toastNoClipboardImage': 'No image found in clipboard. Copy a screenshot first, then press {mod}+V.',
  'studio.toastPasteHint': 'Press {mod}+V directly to paste your screenshot',
  'studio.pasteTip': 'Press {mod}+V anytime to paste OS screenshots (e.g. Save As dialogs)',
  'studio.toastDeletedGuide': 'Guide deleted',
  'studio.toastDeletedStep': 'Step deleted',
  'studio.toastSavedAnnotation': 'Annotations & crop saved',
  'studio.toastMarkerPlaced': 'Placed click marker for step {num}',

  // Step card
  'card.dragTitle': 'Drag to reorder step',
  'card.titlePlaceholder': 'Enter step title…',
  'card.descPlaceholder': 'Optional: add notes, tips, or warnings…',
  'card.redactedBadge': '{count} auto-redacted',
  'card.annotatedBadge': '{count} annotated',
  'card.croppedBadge': 'Cropped',
  'card.annotateBtn': 'Annotate / Crop',
  'card.annotateTitle': 'Blackout, mosaic, highlight, arrow, or smart crop',
  'card.clickMarker': 'Click Marker',
  'card.hideMarkerTitle': 'Hide click marker',
  'card.showMarkerTitle': 'Show click marker',
  'card.addMarkerBtn': 'Add Marker',
  'card.addMarkerTitle': 'Click on screenshot to place numbered step marker',
  'card.cancelPickMarker': 'Cancel',
  'card.pickMarkerBanner': 'Click anywhere on the screenshot below to place the step marker (ESC to cancel)',
  'card.moveUp': 'Move up',
  'card.moveDown': 'Move down',
  'card.deleteStep': 'Delete step',
  'card.deleteStepConfirm': 'Delete step {num}?',
  'card.loadingShot': 'Loading screenshot…',
  'card.imgAlt': 'Step {num}: {title}',

  // Export menu & toasts
  'export.mdZip': 'Markdown (.zip)',
  'export.mdSingle': 'Markdown (Single)',
  'export.html': 'Offline HTML',
  'export.docx': 'Word (.docx)',
  'export.pdf': 'Export PDF',
  'export.toastMdZip': 'Exported Markdown archive (guide.md + images/)',
  'export.toastMdSingle': 'Exported single-file Markdown (inlined images)',
  'export.toastHtml': 'Exported offline single-file HTML',
  'export.toastDocx': 'Exported Word (.docx) document',
  'export.toastPdf': 'Print dialog opened — choose "Save as PDF" as destination',
  'export.toastError': 'Export failed: {error}',

  // Exported document content
  'doc.pageTitleSuffix': 'AutoSOP Guide',
  'doc.summaryMd': '{count} {{count|step|steps}} · Updated {time} · Generated locally by AutoSOP',
  'doc.summarySteps': '{count} {{count|step|steps}}',
  'doc.summaryUpdated': 'Updated: {time}',
  'doc.startUrlLabel': 'Start URL: ',
  'doc.pageUrlLabel': 'Page: ',
  'doc.stepBadge': 'Step {num}',
  'doc.redactedCount': '{count} auto-redacted',
  'doc.footer': 'Generated locally by AutoSOP · No cloud upload',
  'doc.docxFooterPrefix': 'Generated locally by AutoSOP  ·  Page ',
  'doc.docxFooterMid': ' of ',
  'doc.docxFooterSuffix': '',

  // Canvas annotator
  'annotator.title': 'Step {num} Annotate & Crop',
  'annotator.blackout': 'Blackout',
  'annotator.mosaic': 'Mosaic',
  'annotator.highlight': 'Highlight',
  'annotator.arrow': 'Arrow',
  'annotator.crop': 'Free Crop',
  'annotator.marker': 'Click Point',
  'annotator.clearMarker': 'Clear Point',
  'annotator.colorTitle': 'Color {color}',
  'annotator.zoom15': '1.5x Focus',
  'annotator.zoom20': '2x Focus',
  'annotator.resetCrop': 'Reset Crop',
  'annotator.undo': 'Undo',
  'annotator.undoTitle': 'Undo ({mod}+Z)',
  'annotator.clearAll': 'Clear',
  'annotator.loading': 'Loading screenshot canvas…',
  'annotator.hint':
    'Non-destructive: annotations and crops never overwrite the original screenshot ({count} {{count|annotation|annotations}}',
  'annotator.hintCropped': ' · cropped',
  'annotator.hintEnd': ')',

  // Site memory modal
  'siteMemory.title': 'Site Blur Memory',
  'siteMemory.subtitle':
    'Elements picked during recording are remembered per domain and auto-blurred next time',
  'siteMemory.loading': 'Loading saved sites…',
  'siteMemory.emptyLine1': 'No site blur rules saved yet.',
  'siteMemory.emptyLine2': 'Click "Pick Blur" on the recording bar to add elements.',
  'siteMemory.count': '{count} {{count|rule|rules}}',
  'siteMemory.clearHost': 'Clear Site',
  'siteMemory.clearHostConfirm': 'Clear all blur rules for "{host}"?',
  'siteMemory.removeRuleTitle': 'Remove rule',

  // Internal errors
  'err.readImage': 'Failed to read image',
  'err.decodeImage': 'Failed to decode screenshot image',
  'err.exportCanvas': 'Failed to export canvas image',
  'err.convertPng': 'Failed to convert image to PNG',
  'err.timeout': 'Request timed out',
  'err.noResponse': 'No response',
};

export function getShortcutPrefix(): 'Cmd' | 'Ctrl' {
  try {
    const platform =
      (typeof navigator !== 'undefined' &&
        ((navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData
          ?.platform ||
          navigator.platform ||
          navigator.userAgent)) ||
      '';
    return /mac/i.test(platform) ? 'Cmd' : 'Ctrl';
  } catch {
    return 'Ctrl';
  }
}

export const MESSAGES: Record<Locale, Record<MessageKey, string>> = {
  'zh-CN': ZH_CN,
  en: EN,
};

export function t(
  locale: Locale,
  key: MessageKey,
  params?: Record<string, string | number>,
): string {
  const dict = MESSAGES[locale] ?? MESSAGES['zh-CN'];
  let template: string = dict[key] ?? MESSAGES['zh-CN'][key] ?? key;
  if (!params) return template;

  // 轻量单复数支持：{{count|step|steps}}
  template = template.replace(/\{\{(\w+)\|([^|]+)\|([^}]+)\}\}/g, (_match, param, singular, plural) => {
    const raw = params[param];
    return Number(raw) === 1 ? singular : plural;
  });

  for (const [k, v] of Object.entries(params)) {
    template = template.replaceAll(`{${k}}`, String(v));
  }
  return template;
}

export function getCategoryLabel(locale: Locale, category: RedactionCategory): string {
  const key = `cat.${category}` as MessageKey;
  return t(locale, key);
}

const AUTO_STEP_PARAM_KEYS: MessageKey[] = [
  'step.clickButton',
  'step.clickLink',
  'step.inputField',
  'step.passwordField',
  'step.textarea',
  'step.checkbox',
  'step.select',
  'step.tab',
  'step.menuItem',
  'step.clickTarget',
];

const AUTO_STEP_EXACT_KEYS: MessageKey[] = [
  'step.clickPage',
  'step.clickButtonGeneric',
  'step.clickLinkGeneric',
  'step.inputFieldGeneric',
  'step.passwordFieldGeneric',
  'step.textareaGeneric',
  'step.checkboxGeneric',
  'step.selectGeneric',
  'step.tabGeneric',
  'step.menuItemGeneric',
  'step.clickArea',
  'step.manualCapture',
];

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * 如果步骤标题匹配任一语言的自动生成模板，则按目标语言实时转换；
 * 用户手工修改过的自定义标题原样保留。
 */
export function localizeAutoStepTitle(title: string, targetLocale: Locale): string {
  if (!title) return title;
  const sourceLocale: Locale = targetLocale === 'en' ? 'zh-CN' : 'en';

  for (const key of AUTO_STEP_EXACT_KEYS) {
    if (title === MESSAGES[sourceLocale][key]) {
      return MESSAGES[targetLocale][key];
    }
  }

  for (const key of AUTO_STEP_PARAM_KEYS) {
    const srcTemplate = MESSAGES[sourceLocale][key];
    const [prefix, suffix] = srcTemplate.split('{label}');
    if (prefix === undefined || suffix === undefined) continue;
    const regex = new RegExp(`^${escapeRegExp(prefix)}(.+)${escapeRegExp(suffix)}$`);
    const match = title.match(regex);
    if (match && match[1]) {
      return t(targetLocale, key, { label: match[1] });
    }
  }

  const numSrcTemplate = MESSAGES[sourceLocale]['step.defaultStepTitle'];
  const [nPre, nSuf] = numSrcTemplate.split('{num}');
  if (nPre !== undefined && nSuf !== undefined) {
    const numMatch = title.match(new RegExp(`^${escapeRegExp(nPre)}(\\d+)${escapeRegExp(nSuf)}$`));
    if (numMatch && numMatch[1]) {
      return t(targetLocale, 'step.defaultStepTitle', { num: numMatch[1] });
    }
  }

  return title;
}
