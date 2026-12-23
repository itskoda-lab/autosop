// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DomRedactor, REDACTION_HOST_ID } from '../src/core/redaction/domRedactor';
import { DEFAULT_REDACTION_SETTINGS } from '../src/types';

function makeRect(left: number, top: number, width: number, height: number): DOMRect {
  return {
    left,
    top,
    right: left + width,
    bottom: top + height,
    width,
    height,
    x: left,
    y: top,
    toJSON() {
      return {};
    },
  } as DOMRect;
}

describe('DomRedactor (non-destructive Shadow DOM masking)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    document.getElementById(REDACTION_HOST_ID)?.remove();
    vi.restoreAllMocks();
  });

  it('renders Shadow DOM masks without mutating host text nodes and cleans up on destroy', () => {
    document.body.innerHTML = `
      <div>
        <p id="p1">联系邮箱：zhangsan@example.com</p>
        <input id="pwd" type="password" value="SecretPass123" />
      </div>
    `;
    const p1 = document.getElementById('p1')!;
    const originalTextNode = p1.firstChild!;
    const originalText = originalTextNode.nodeValue;

    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() =>
      makeRect(20, 20, 260, 28),
    );
    const fakeRange = {
      setStart: vi.fn(),
      setEnd: vi.fn(),
      getClientRects: () => [makeRect(80, 24, 150, 18)],
    };
    vi.spyOn(document, 'createRange').mockReturnValue(fakeRange as unknown as Range);

    const redactor = new DomRedactor(DEFAULT_REDACTION_SETTINGS);
    redactor.start();

    const host = document.getElementById(REDACTION_HOST_ID);
    expect(host).not.toBeNull();
    expect(host?.shadowRoot).not.toBeNull();

    const masks = host?.shadowRoot?.querySelectorAll('.ms-mask') ?? [];
    expect(masks.length).toBe(2); // 1 email text range + 1 password input

    // 确认宿主 DOM 文本节点完全未被修改或拆分
    expect(p1.firstChild).toBe(originalTextNode);
    expect(p1.firstChild?.nodeValue).toBe(originalText);

    // 切换为纯色模式
    redactor.updateSettings({ ...DEFAULT_REDACTION_SETTINGS, blurStyle: 'solid' });
    const solidMasks = host?.shadowRoot?.querySelectorAll('.ms-mask--solid') ?? [];
    expect(solidMasks.length).toBe(2);

    // 销毁后完全移除宿主节点
    redactor.destroy();
    expect(document.getElementById(REDACTION_HOST_ID)).toBeNull();
  });

  it('masks manually selected site selectors and clears them cleanly', () => {
    document.body.innerHTML = `
      <div>
        <span id="custom-secret">内部代号：星辰计划</span>
        <span id="safe-text">公开说明文字</span>
      </div>
    `;

    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(() =>
      makeRect(10, 10, 180, 24),
    );

    const redactor = new DomRedactor(DEFAULT_REDACTION_SETTINGS);
    redactor.setManualSelectors(['#custom-secret']);
    redactor.start();

    const host = document.getElementById(REDACTION_HOST_ID);
    expect(host?.shadowRoot?.querySelectorAll('.ms-mask').length).toBe(1);

    // 清空选择器后遮罩随之消失
    redactor.setManualSelectors([]);
    expect(host?.shadowRoot?.querySelectorAll('.ms-mask').length).toBe(0);

    redactor.destroy();
  });
});
