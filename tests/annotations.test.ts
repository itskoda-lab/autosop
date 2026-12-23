import { describe, expect, it } from 'vitest';
import { clampCropRegion, computeSmartZoomCrop } from '../src/core/capture/imageUtils';

describe('annotations and Smart Zoom crop helpers', () => {
  it('centers Smart Zoom crop around click point', () => {
    const c = computeSmartZoomCrop(0.5, 0.5, 2);
    expect(c.width).toBeCloseTo(0.5);
    expect(c.height).toBeCloseTo(0.5);
    expect(c.x).toBeCloseTo(0.25);
    expect(c.y).toBeCloseTo(0.25);
  });

  it('clamps Smart Zoom crop cleanly within [0, 1] at edges', () => {
    const topLeft = computeSmartZoomCrop(0.02, 0.03, 2);
    expect(topLeft.x).toBe(0);
    expect(topLeft.y).toBe(0);
    expect(topLeft.x + topLeft.width).toBeCloseTo(0.5);
    expect(topLeft.y + topLeft.height).toBeCloseTo(0.5);

    const bottomRight = computeSmartZoomCrop(0.98, 0.99, 1.5);
    expect(bottomRight.width).toBeCloseTo(2 / 3);
    expect(bottomRight.height).toBeCloseTo(2 / 3);
    expect(bottomRight.x + bottomRight.width).toBeCloseTo(1);
    expect(bottomRight.y + bottomRight.height).toBeCloseTo(1);
  });

  it('clamps arbitrary crop regions to minimum valid size', () => {
    const clamped = clampCropRegion({ x: 0.99, y: -0.2, width: 0.01, height: 2 });
    expect(clamped.width).toBe(0.05);
    expect(clamped.x).toBeCloseTo(0.95);
    expect(clamped.y).toBe(0);
    expect(clamped.height).toBe(1);
  });
});
