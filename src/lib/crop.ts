export interface Offset {
  x: number;
  y: number;
}
export interface CropState {
  zoom: number;
  offset: Offset;
}
export interface Frame {
  imageW: number;
  imageH: number;
  viewport: number;
}

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

function clamp(value: number, min: number, max: number): number {
  const clamped = Math.min(max, Math.max(min, value));
  return clamped === 0 ? 0 : clamped;
}

export function coverScale({ imageW, imageH, viewport }: Frame): number {
  return viewport / Math.min(imageW, imageH);
}

export function clampZoom(zoom: number): number {
  return clamp(zoom, MIN_ZOOM, MAX_ZOOM);
}

export function clampOffset({ zoom, offset }: CropState, frame: Frame): Offset {
  const s = coverScale(frame) * zoom;
  const maxX = (frame.imageW * s - frame.viewport) / 2;
  const maxY = (frame.imageH * s - frame.viewport) / 2;
  return { x: clamp(offset.x, -maxX, maxX), y: clamp(offset.y, -maxY, maxY) };
}

export function zoomAround(
  state: CropState,
  { factor, point }: { factor: number; point: Offset },
  frame: Frame,
): CropState {
  const zoom = clampZoom(state.zoom * factor);
  const k = zoom / state.zoom;
  const offset = {
    x: point.x - (point.x - state.offset.x) * k,
    y: point.y - (point.y - state.offset.y) * k,
  };
  return { zoom, offset: clampOffset({ zoom, offset }, frame) };
}

export function sourceRect(
  state: CropState,
  frame: Frame,
): { x: number; y: number; size: number } {
  const s = coverScale(frame) * state.zoom;
  const size = frame.viewport / s;
  const centreX = frame.imageW / 2 - state.offset.x / s;
  const centreY = frame.imageH / 2 - state.offset.y / s;
  return { x: centreX - size / 2, y: centreY - size / 2, size };
}
