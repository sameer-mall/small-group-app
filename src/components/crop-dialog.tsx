"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { renderCrop, useCropper, VIEWPORT } from "@/components/use-cropper";
import { MAX_ZOOM, MIN_ZOOM } from "@/lib/crop";

interface Handlers {
  onCancel: () => void;
  onCrop: (photo: Blob) => void;
  onUnreadable: () => void;
}

export function CropDialog({ src, ...handlers }: { src: string | null } & Handlers) {
  return (
    <Dialog open={src !== null} onOpenChange={(open) => !open && handlers.onCancel()}>
      <DialogContent showCloseButton={false}>
        {src && <Cropper key={src} src={src} {...handlers} />}
      </DialogContent>
    </Dialog>
  );
}

function Cropper({ src, onCancel, onCrop, onUnreadable }: { src: string } & Handlers) {
  const { state, frame, scale, showImage, onSlider, viewportProps } = useCropper();
  const [exporting, setExporting] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  async function confirm() {
    if (!imgRef.current || !frame) return;
    setExporting(true);
    try {
      const photo = await renderCrop(imgRef.current, state, frame);
      if (photo) onCrop(photo);
      else onUnreadable();
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="font-serif text-xl font-semibold">Frame your photo</DialogTitle>
        <DialogDescription>Drag to move. Pinch or use the slider to zoom.</DialogDescription>
      </DialogHeader>

      <div
        data-testid="crop-viewport"
        className="bg-muted relative mx-auto touch-none overflow-hidden rounded-xl select-none"
        style={{ width: VIEWPORT, height: VIEWPORT }}
        {...viewportProps}
      >
        <img
          ref={imgRef}
          src={src}
          alt=""
          draggable={false}
          onLoad={(e) => {
            const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
            if (w === 0 || h === 0) onUnreadable();
            else showImage(w, h);
          }}
          onError={onUnreadable}
          className="pointer-events-none absolute top-1/2 left-1/2 h-auto max-w-none"
          style={
            frame
              ? {
                  width: frame.imageW * scale,
                  height: frame.imageH * scale,
                  transform: `translate(calc(-50% + ${state.offset.x}px), calc(-50% + ${state.offset.y}px))`,
                }
              : { visibility: "hidden" }
          }
        />
        <div className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_999px_rgba(0,0,0,0.45)]" />
      </div>

      <label className="flex items-center gap-3 text-sm">
        <span className="text-muted-foreground">Zoom</span>
        <input
          type="range"
          min={MIN_ZOOM}
          max={MAX_ZOOM}
          step={0.01}
          value={state.zoom}
          onChange={onSlider}
          disabled={!frame}
          className="accent-primary flex-1"
        />
      </label>

      <div className="flex gap-2">
        <Button type="button" variant="outline" className="flex-1" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="button" className="flex-1" onClick={confirm} disabled={!frame || exporting}>
          Use photo
        </Button>
      </div>
    </>
  );
}
