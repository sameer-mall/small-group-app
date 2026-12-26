import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, PointerEvent } from "react";
import { clampOffset, coverScale, sourceRect, zoomAround } from "@/lib/crop";
import type { CropState, Frame, Offset } from "@/lib/crop";

const CROP_OUTPUT_SIZE = 1024;
export const VIEWPORT = 280;

const INITIAL: CropState = { zoom: 1, offset: { x: 0, y: 0 } };

function distance(a: Offset, b: Offset) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function midpoint(a: Offset, b: Offset): Offset {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function pointIn(viewport: Element, e: { clientX: number; clientY: number }): Offset {
  const rect = viewport.getBoundingClientRect();
  return { x: e.clientX - rect.left - VIEWPORT / 2, y: e.clientY - rect.top - VIEWPORT / 2 };
}

function pan({ zoom, offset }: CropState, move: { from: Offset; to: Offset }, frame: Frame): CropState {
  const moved = { x: offset.x + move.to.x - move.from.x, y: offset.y + move.to.y - move.from.y };
  return { zoom, offset: clampOffset({ zoom, offset: moved }, frame) };
}

export function useCropper() {
  const [frame, setFrame] = useState<Frame | null>(null);
  const [state, setState] = useState<CropState>(INITIAL);
  const viewportRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Offset>());

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !frame) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const point = pointIn(viewport, e);
      const factor = Math.exp(-e.deltaY * 0.002);
      setState((s) => zoomAround(s, { factor, point }, frame));
    };
    viewport.addEventListener("wheel", onWheel, { passive: false });
    return () => viewport.removeEventListener("wheel", onWheel);
  }, [frame]);

  function onPointerDown(e: PointerEvent) {
    if (!frame) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, pointIn(e.currentTarget, e));
  }

  function onPointerMove(e: PointerEvent) {
    const previous = pointers.current.get(e.pointerId);
    if (!frame || !previous) return;
    const current = pointIn(e.currentTarget, e);
    const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1];
    pointers.current.set(e.pointerId, current);

    if (!other) {
      setState((s) => pan(s, { from: previous, to: current }, frame));
      return;
    }

    const spread = distance(previous, other);
    if (spread === 0) return;
    const factor = distance(current, other) / spread;
    const from = midpoint(previous, other);
    const to = midpoint(current, other);
    setState((s) => pan(zoomAround(s, { factor, point: from }, frame), { from, to }, frame));
  }

  function onPointerEnd(e: PointerEvent) {
    pointers.current.delete(e.pointerId);
  }

  function onSlider(e: ChangeEvent<HTMLInputElement>) {
    if (!frame) return;
    const zoom = Number(e.target.value);
    setState((s) => zoomAround(s, { factor: zoom / s.zoom, point: { x: 0, y: 0 } }, frame));
  }

  return {
    state,
    frame,
    showImage: (imageW: number, imageH: number) => setFrame({ imageW, imageH, viewport: VIEWPORT }),
    scale: frame ? coverScale(frame) * state.zoom : 1,
    onSlider,
    viewportProps: {
      ref: viewportRef,
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerEnd,
      onPointerCancel: onPointerEnd,
    },
  };
}

export async function renderCrop(
  image: HTMLImageElement,
  state: CropState,
  frame: Frame,
): Promise<Blob | null> {
  const rect = sourceRect(state, frame);
  const canvas = document.createElement("canvas");
  canvas.width = CROP_OUTPUT_SIZE;
  canvas.height = CROP_OUTPUT_SIZE;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(image, rect.x, rect.y, rect.size, rect.size, 0, 0, CROP_OUTPUT_SIZE, CROP_OUTPUT_SIZE);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
}
