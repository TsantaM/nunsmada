"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Move, RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";

const MIN_ZOOM = 0.4;
const MAX_ZOOM = 3;
const ZOOM_STEP = 1.25;

type Point = { x: number; y: number };
type DragState = { pointerId: number; start: Point; origin: Point };
type PinchState = { startDist: number; startZoom: number; startOffset: Point; startMid: Point };

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function distance(a: Point, b: Point) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

/** Zone de bracket déplaçable et zoomable à la souris, au doigt ou au trackpad. */
export function BracketCanvas({
  children,
  compact = false,
}: {
  children: React.ReactNode;
  compact?: boolean;
}) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const drag = useRef<DragState | null>(null);
  const pinch = useRef<PinchState | null>(null);
  const offsetRef = useRef<Point>({ x: 0, y: 0 });
  const zoomRef = useRef(1);

  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [dragging, setDragging] = useState(false);

  const setView = useCallback((nextOffset: Point, nextZoom: number) => {
    offsetRef.current = nextOffset;
    zoomRef.current = nextZoom;
    setOffset(nextOffset);
    setZoom(nextZoom);
  }, []);

  const toLocal = useCallback((client: Point): Point => {
    const rect = canvasRef.current?.getBoundingClientRect();
    return { x: client.x - (rect?.left ?? 0), y: client.y - (rect?.top ?? 0) };
  }, []);

  // Empêche le zoom / défilement de la page pendant le pincement à deux doigts.
  useEffect(() => {
    const el = canvasRef.current;
    if (!el) return;

    function blockNativeZoom(event: TouchEvent) {
      if (event.touches.length >= 2) event.preventDefault();
    }
    function blockGesture(event: Event) {
      event.preventDefault();
    }
    function onWheel(event: WheelEvent) {
      // Pincement sur trackpad (ou Ctrl + molette) : zoom centré sur le curseur.
      if (!event.ctrlKey) return;
      event.preventDefault();
      const cursor = toLocal({ x: event.clientX, y: event.clientY });
      const currentZoom = zoomRef.current;
      const nextZoom = clamp(currentZoom * Math.exp(-event.deltaY * 0.01), MIN_ZOOM, MAX_ZOOM);
      const currentOffset = offsetRef.current;
      const contentX = (cursor.x - currentOffset.x) / currentZoom;
      const contentY = (cursor.y - currentOffset.y) / currentZoom;
      setView(
        {
          x: cursor.x - contentX * nextZoom,
          y: cursor.y - contentY * nextZoom,
        },
        nextZoom,
      );
    }

    el.addEventListener("touchstart", blockNativeZoom, { passive: false });
    el.addEventListener("touchmove", blockNativeZoom, { passive: false });
    el.addEventListener("gesturestart", blockGesture, { passive: false });
    el.addEventListener("gesturechange", blockGesture, { passive: false });
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("touchstart", blockNativeZoom);
      el.removeEventListener("touchmove", blockNativeZoom);
      el.removeEventListener("gesturestart", blockGesture);
      el.removeEventListener("gesturechange", blockGesture);
      el.removeEventListener("wheel", onWheel);
    };
  }, [setView, toLocal]);

  function startPinch() {
    const points = [...pointers.current.values()].map(toLocal);
    if (points.length < 2) return;
    pinch.current = {
      startDist: Math.max(1, distance(points[0], points[1])),
      startZoom: zoomRef.current,
      startOffset: offsetRef.current,
      startMid: midpoint(points[0], points[1]),
    };
    drag.current = null;
    setDragging(true);
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const target = event.target as HTMLElement;
    // Ne pas intercepter les clics sur les liens, boutons et champs.
    if (
      pointers.current.size === 0 &&
      target.closest("a, button, input, label, form, select, textarea")
    ) {
      return;
    }

    const client = { x: event.clientX, y: event.clientY };
    pointers.current.set(event.pointerId, client);

    if (pointers.current.size >= 2) {
      startPinch();
    } else {
      // La capture (et le déplacement) ne démarre qu'après un vrai geste :
      // un simple clic sur une carte du bracket doit rester cliquable.
      drag.current = { pointerId: event.pointerId, start: client, origin: offsetRef.current };
    }
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (pinch.current && pointers.current.size >= 2) {
      const points = [...pointers.current.values()].map(toLocal);
      const nextDist = distance(points[0], points[1]);
      const nextMid = midpoint(points[0], points[1]);
      const { startDist, startZoom, startOffset, startMid } = pinch.current;
      const nextZoom = clamp((startZoom * nextDist) / startDist, MIN_ZOOM, MAX_ZOOM);
      const contentX = (startMid.x - startOffset.x) / startZoom;
      const contentY = (startMid.y - startOffset.y) / startZoom;
      setView(
        {
          x: nextMid.x - contentX * nextZoom,
          y: nextMid.y - contentY * nextZoom,
        },
        nextZoom,
      );
      return;
    }

    const current = drag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    if (distance(current.start, { x: event.clientX, y: event.clientY }) < 4) return;
    if (!dragging) {
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Capture indisponible (ex. événement synthétique).
      }
      setDragging(true);
    }
    setView(
      {
        x: current.origin.x + (event.clientX - current.start.x),
        y: current.origin.y + (event.clientY - current.start.y),
      },
      zoomRef.current,
    );
  }

  function handlePointerEnd(event: React.PointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.delete(event.pointerId);
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Capture déjà relâchée.
    }

    if (pointers.current.size < 2) pinch.current = null;

    if (pointers.current.size === 1) {
      const [remainingId, remainingClient] = [...pointers.current.entries()][0];
      drag.current = {
        pointerId: remainingId,
        start: remainingClient,
        origin: offsetRef.current,
      };
    } else if (pointers.current.size === 0) {
      drag.current = null;
      setDragging(false);
    }
  }

  function zoomBy(factor: number) {
    const rect = canvasRef.current?.getBoundingClientRect();
    const center = { x: (rect?.width ?? 0) / 2, y: (rect?.height ?? 0) / 2 };
    const currentZoom = zoomRef.current;
    const nextZoom = clamp(currentZoom * factor, MIN_ZOOM, MAX_ZOOM);
    const currentOffset = offsetRef.current;
    const contentX = (center.x - currentOffset.x) / currentZoom;
    const contentY = (center.y - currentOffset.y) / currentZoom;
    setView(
      {
        x: center.x - contentX * nextZoom,
        y: center.y - contentY * nextZoom,
      },
      nextZoom,
    );
  }

  function recenter() {
    pointers.current.clear();
    drag.current = null;
    pinch.current = null;
    setDragging(false);
    setView({ x: 0, y: 0 }, 1);
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Move className="h-3.5 w-3.5 text-orange-400" />
          Glisser pour déplacer · Pincer à deux doigts pour zoomer
        </span>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs"
            aria-label="Dézoomer le bracket"
            onClick={() => zoomBy(1 / ZOOM_STEP)}
            disabled={zoom <= MIN_ZOOM}
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </Button>
          <span className="w-11 text-center font-mono text-[11px]">
            {Math.round(zoom * 100)}%
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs"
            aria-label="Zoomer le bracket"
            onClick={() => zoomBy(ZOOM_STEP)}
            disabled={zoom >= MAX_ZOOM}
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs"
            onClick={recenter}
          >
            <RotateCcw className="h-3 w-3" />
            Recentrer
          </Button>
        </div>
      </div>

      <div
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className={`relative w-full touch-none overscroll-contain select-none overflow-hidden rounded-lg border border-border/60 bg-background/40 ${
          compact ? "h-[52vh] min-h-[340px]" : "h-[70vh] min-h-[420px]"
        } ${
          dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        <div
          className="w-max p-3"
          style={{
            transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${zoom})`,
            transformOrigin: "0 0",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
