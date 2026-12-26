import { describe, expect, it } from "vitest";
import { clampOffset, clampZoom, coverScale, MAX_ZOOM, sourceRect, zoomAround } from "./crop";

const FRAME = { imageW: 400, imageH: 200, viewport: 100 };

describe("coverScale", () => {
  it("makes the shorter side fill the viewport", () => {
    expect(coverScale(FRAME)).toBe(0.5);
    expect(coverScale({ ...FRAME, imageW: 200, imageH: 400 })).toBe(0.5);
    expect(coverScale({ ...FRAME, imageW: 100, imageH: 100 })).toBe(1);
  });
});

describe("clampZoom", () => {
  it("keeps zoom between 1 and MAX_ZOOM", () => {
    expect(clampZoom(0.2)).toBe(1);
    expect(clampZoom(2.5)).toBe(2.5);
    expect(clampZoom(9)).toBe(MAX_ZOOM);
  });
});

describe("clampOffset", () => {
  it("keeps every viewport pixel on the image", () => {
    expect(clampOffset({ zoom: 1, offset: { x: 80, y: 10 } }, FRAME)).toEqual({ x: 50, y: 0 });
    expect(clampOffset({ zoom: 1, offset: { x: -80, y: -10 } }, FRAME)).toEqual({ x: -50, y: 0 });
  });

  it("allows more travel when zoomed in", () => {
    expect(clampOffset({ zoom: 2, offset: { x: 999, y: 999 } }, FRAME)).toEqual({ x: 150, y: 50 });
  });
});

function imagePointAt(
  point: { x: number; y: number },
  state: { zoom: number; offset: { x: number; y: number } },
) {
  const s = coverScale(FRAME) * state.zoom;
  return { x: FRAME.imageW / 2 + (point.x - state.offset.x) / s, y: FRAME.imageH / 2 + (point.y - state.offset.y) / s };
}

describe("zoomAround", () => {
  const centred = { zoom: 1, offset: { x: 0, y: 0 } };

  it("zooming at the centre leaves the centre in place", () => {
    expect(zoomAround(centred, { factor: 2, point: { x: 0, y: 0 } }, FRAME)).toEqual({
      zoom: 2,
      offset: { x: 0, y: 0 },
    });
  });

  it("keeps the image point under the fingers fixed", () => {
    const point = { x: 20, y: -10 };
    const before = imagePointAt(point, centred);
    const after = zoomAround(centred, { factor: 1.5, point }, FRAME);
    expect(after.zoom).toBe(1.5);
    const afterPoint = imagePointAt(point, after);
    expect(afterPoint.x).toBeCloseTo(before.x);
    expect(afterPoint.y).toBeCloseTo(before.y);
  });

  it("clamps the zoom and then the offset", () => {
    const out = zoomAround({ zoom: 3.5, offset: { x: 0, y: 0 } }, { factor: 2, point: { x: 40, y: 40 } }, FRAME);
    expect(out.zoom).toBe(MAX_ZOOM);
    expect(Math.abs(out.offset.x)).toBeLessThanOrEqual(350);
    expect(Math.abs(out.offset.y)).toBeLessThanOrEqual(150);
  });

  it("zooming out past 1 stays at 1 and recentres as needed", () => {
    const out = zoomAround({ zoom: 1.2, offset: { x: 60, y: 10 } }, { factor: 0.5, point: { x: 0, y: 0 } }, FRAME);
    expect(out).toEqual({ zoom: 1, offset: { x: 50, y: 0 } });
  });
});

describe("sourceRect", () => {
  it("is the centre square at zoom 1 with no offset", () => {
    expect(sourceRect({ zoom: 1, offset: { x: 0, y: 0 } }, FRAME)).toEqual({
      x: 100,
      y: 0,
      size: 200,
    });
  });

  it("moves the other way from the offset: image dragged right shows its left side", () => {
    expect(sourceRect({ zoom: 1, offset: { x: 50, y: 0 } }, FRAME)).toEqual({
      x: 0,
      y: 0,
      size: 200,
    });
  });

  it("shrinks with zoom", () => {
    expect(sourceRect({ zoom: 2, offset: { x: 0, y: 0 } }, FRAME)).toEqual({
      x: 150,
      y: 50,
      size: 100,
    });
  });
});
