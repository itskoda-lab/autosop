// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { findMatchingManualSelector } from '../src/content/ElementPicker';

describe('findMatchingManualSelector', () => {
  it('matches exact element and nested descendants of a manually blurred container', () => {
    document.body.innerHTML = `
      <div id="secret-card" class="card">
        <span id="secret-name">内部客户</span>
        <div class="nested">
          <em id="deep-text">敏感备注</em>
        </div>
      </div>
      <p id="normal-text">普通文本</p>
    `;

    const secretCard = document.getElementById('secret-card')!;
    const secretName = document.getElementById('secret-name')!;
    const deepText = document.getElementById('deep-text')!;
    const normalText = document.getElementById('normal-text')!;

    expect(findMatchingManualSelector(secretName, ['#secret-name'])).toBe('#secret-name');
    expect(findMatchingManualSelector(secretCard, ['#secret-card'])).toBe('#secret-card');
    expect(findMatchingManualSelector(deepText, ['#secret-card'])).toBe('#secret-card');
    // 优先匹配最直接/更近的层级
    expect(findMatchingManualSelector(secretName, ['#secret-card', '#secret-name'])).toBe(
      '#secret-name',
    );
    expect(findMatchingManualSelector(normalText, ['#secret-card', '#secret-name'])).toBeNull();
  });

  it('safely ignores invalid CSS selectors', () => {
    document.body.innerHTML = `<span id="target">测试</span>`;
    const target = document.getElementById('target')!;
    expect(findMatchingManualSelector(target, ['[[[invalid', '#target'])).toBe('#target');
    expect(findMatchingManualSelector(target, ['[[[invalid'])).toBeNull();
  });
});
