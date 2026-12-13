'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Trash2,
  RotateCw,
  RotateCcw,
  Sparkles,
  ZoomIn,
  ZoomOut,
  Crop,
  Layers,
  ArrowUp,
  ArrowDown,
  ChevronsUp,
  ChevronsDown,
  LayoutGrid,
  Copy,
  Grid,
  Eye,
  EyeOff,
  Maximize2,
  Eraser,
  Paintbrush,
  Undo2,
  RotateCcw as ResetIcon,
} from 'lucide-react';
import {
  BOUQUET_WRAPPINGS,
  GIFT_BOX_WRAPPINGS,
  HAMPERS_WRAPPINGS,
  BouquetWrappingOption,
} from '@/lib/wrappings';

export interface CropInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface PlacedCanvasItem {
  id: string;
  componentId: string;
  name: string;
  kind: 'ISI' | 'TAMBAHAN';
  price: number;
  unitSize: number;
  image?: string;
  erasedImage?: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  rotation: number; // degrees -180 to 180
  scale: number; // 0.3 to 2.8
  crop?: CropInsets;
  cornerRadius?: number; // 0 to 50% (sudut tumpul)
}

export type BouquetLayoutType = 'fan' | 'round' | 'cascade' | 'symmetric' | 'heart';

interface VisualBouquetCanvasProps {
  boxType: any;
  variant: any;
  placedItems: PlacedCanvasItem[];
  onItemsChange: (items: PlacedCanvasItem[]) => void;
  onAddItem: (component: any) => void;
  selectedWrapping?: BouquetWrappingOption;
  onSelectWrapping?: (wrapping: BouquetWrappingOption) => void;
  onDuplicateItem?: (item: PlacedCanvasItem) => void;
  readOnly?: boolean;
}

const DEFAULT_CROP: CropInsets = { top: 0, right: 0, bottom: 0, left: 0 };
const ERASER_CANVAS_W = 360;
const ERASER_CANVAS_H = 480;

function getContainRect(imgW: number, imgH: number, boxW: number, boxH: number) {
  if (!imgW || !imgH) return { dx: 0, dy: 0, dw: boxW, dh: boxH };
  const s = Math.min(boxW / imgW, boxH / imgH);
  const dw = imgW * s;
  const dh = imgH * s;
  return {
    dx: (boxW - dw) / 2,
    dy: (boxH - dh) / 2,
    dw,
    dh,
  };
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

interface EraserSurfaceProps {
  originalSrc: string;
  currentSrc: string;
  brushSize: number;
  mode: 'erase' | 'restore';
  crop: CropInsets;
  cornerRadius: number;
  onCommitDataUrl: (dataUrl: string) => void;
  className?: string;
  showCheckerboard?: boolean;
}

function EraserCanvasSurface({
  originalSrc,
  currentSrc,
  brushSize,
  mode,
  crop,
  cornerRadius,
  onCommitDataUrl,
  className = '',
  showCheckerboard = false,
}: EraserSurfaceProps) {
  const surfaceRef = useRef<HTMLCanvasElement>(null);
  const origImgRef = useRef<HTMLImageElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const lastCommittedUrlRef = useRef<string | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; visible: boolean }>({
    x: 0,
    y: 0,
    visible: false,
  });

  // Load original & current image onto canvas whenever currentSrc changes externally
  useEffect(() => {
    if (lastCommittedUrlRef.current && currentSrc === lastCommittedUrlRef.current) {
      return;
    }
    lastCommittedUrlRef.current = null;
    let active = true;
    async function init() {
      try {
        const [origImg, curImg] = await Promise.all([
          loadImageElement(originalSrc),
          currentSrc === originalSrc ? Promise.resolve(null) : loadImageElement(currentSrc),
        ]);
        if (!active) return;
        origImgRef.current = origImg;

        const canvas = surfaceRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.clearRect(0, 0, ERASER_CANVAS_W, ERASER_CANVAS_H);
        const drawSource = curImg || origImg;
        const { dx, dy, dw, dh } = getContainRect(drawSource.width, drawSource.height, ERASER_CANVAS_W, ERASER_CANVAS_H);
        ctx.drawImage(drawSource, dx, dy, dw, dh);
      } catch (err) {
        console.error('Failed to load eraser image:', err);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [originalSrc, currentSrc]);

  // Safety cleanup so drawingRef never gets stuck if pointerUp occurs outside
  useEffect(() => {
    const resetDrawing = () => {
      drawingRef.current = false;
      lastPointRef.current = null;
    };
    window.addEventListener('pointerup', resetDrawing);
    window.addEventListener('blur', resetDrawing);
    return () => {
      window.removeEventListener('pointerup', resetDrawing);
      window.removeEventListener('blur', resetDrawing);
    };
  }, []);

  const paintStroke = useCallback(
    (x1: number, y1: number, x2: number, y2: number) => {
      const canvas = surfaceRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const radius = brushSize / 2;

      if (mode === 'erase') {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = brushSize;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(x2, y2, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (origImgRef.current) {
        const orig = origImgRef.current;
        const { dx, dy, dw, dh } = getContainRect(orig.width, orig.height, ERASER_CANVAS_W, ERASER_CANVAS_H);
        const dist = Math.hypot(x2 - x1, y2 - y1);
        const steps = Math.max(1, Math.ceil(dist / Math.max(2, radius * 0.35)));
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const cx = x1 + (x2 - x1) * t;
          const cy = y1 + (y2 - y1) * t;
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(orig, dx, dy, dw, dh);
          ctx.restore();
        }
      }
    },
    [brushSize, mode]
  );

  const getLocalCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = surfaceRef.current;
    if (!canvas) return { x: 0, y: 0, cssX: 0, cssY: 0 };
    const cssW = canvas.clientWidth || ERASER_CANVAS_W;
    const cssH = canvas.clientHeight || ERASER_CANVAS_H;
    const cssX = e.nativeEvent.offsetX;
    const cssY = e.nativeEvent.offsetY;
    return {
      x: (cssX / cssW) * ERASER_CANVAS_W,
      y: (cssY / cssH) * ERASER_CANVAS_H,
      cssX,
      cssY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getLocalCoords(e);
    drawingRef.current = true;
    lastPointRef.current = { x: pt.x, y: pt.y };
    paintStroke(pt.x, pt.y, pt.x, pt.y);
    setCursorPos({ x: pt.cssX, y: pt.cssY, visible: true });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.stopPropagation();
    const pt = getLocalCoords(e);
    setCursorPos({ x: pt.cssX, y: pt.cssY, visible: true });
    if (!drawingRef.current || !lastPointRef.current) return;
    paintStroke(lastPointRef.current.x, lastPointRef.current.y, pt.x, pt.y);
    lastPointRef.current = { x: pt.x, y: pt.y };
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore if already released
    }
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPointRef.current = null;
    const canvas = surfaceRef.current;
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      lastCommittedUrlRef.current = dataUrl;
      onCommitDataUrl(dataUrl);
    } catch (err) {
      console.error('Could not export erased image:', err);
    }
  };

  const canvasClientW = surfaceRef.current?.clientWidth || ERASER_CANVAS_W;
  const cursorCssDiameter = Math.max(8, (brushSize / ERASER_CANVAS_W) * canvasClientW);

  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={
        showCheckerboard
          ? {
              backgroundImage:
                'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
              backgroundSize: '16px 16px',
              backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
              backgroundColor: '#f8fafc',
            }
          : undefined
      }
    >
      <canvas
        ref={surfaceRef}
        width={ERASER_CANVAS_W}
        height={ERASER_CANVAS_H}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        onPointerLeave={() => setCursorPos((prev) => ({ ...prev, visible: false }))}
        style={{
          clipPath: `inset(${crop.top}% ${crop.right}% ${crop.bottom}% ${crop.left}% round ${cornerRadius}%)`,
        }}
        className="w-full h-full touch-none cursor-none block"
      />
      {cursorPos.visible && (
        <div
          className={`pointer-events-none absolute rounded-full border-2 -translate-x-1/2 -translate-y-1/2 ${
            mode === 'erase' ? 'border-rose-600 bg-rose-500/20' : 'border-emerald-600 bg-emerald-500/20'
          }`}
          style={{
            left: cursorPos.x,
            top: cursorPos.y,
            width: cursorCssDiameter,
            height: cursorCssDiameter,
          }}
        />
      )}
    </div>
  );
}

export default function VisualBouquetCanvas({
  boxType,
  variant,
  placedItems,
  onItemsChange,
  onAddItem,
  selectedWrapping,
  onSelectWrapping,
  onDuplicateItem,
  readOnly = false,
}: VisualBouquetCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [draggingItemId, setDraggingItemId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Direct canvas resize / crop drag interaction state
  const [resizeDrag, setResizeDrag] = useState<{
    itemId: string;
    startClientX: number;
    startClientY: number;
    startScale: number;
    centerX: number;
    centerY: number;
  } | null>(null);

  const [cropDrag, setCropDrag] = useState<{
    itemId: string;
    edge: 'top' | 'bottom' | 'left' | 'right';
    startClientX: number;
    startClientY: number;
    startCrop: CropInsets;
    boxWidth: number;
    boxHeight: number;
  } | null>(null);

  // Studio workspace controls
  const [canvasZoom, setCanvasZoom] = useState<number>(1);
  const [showGrid, setShowGrid] = useState<boolean>(false);
  const [frontPocketEnabled, setFrontPocketEnabled] = useState<boolean>(true);
  const [editorTab, setEditorTab] = useState<'transform' | 'crop' | 'eraser' | 'layer'>('transform');
  const [activeLayout, setActiveLayout] = useState<BouquetLayoutType | null>(null);

  // Eraser studio controls & undo history per item
  const [eraserBrushSize, setEraserBrushSize] = useState<number>(28);
  const [eraserMode, setEraserMode] = useState<'erase' | 'restore'>('erase');
  const [eraserHistory, setEraserHistory] = useState<Record<string, (string | undefined)[]>>({});

  // Allow Escape key to release Eraser / Crop mode cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (editorTab === 'eraser' || editorTab === 'crop')) {
        setEditorTab('transform');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editorTab]);

  const isHamper = boxType?.slug?.includes('hampers');
  const isBox = boxType?.slug?.includes('kotak');
  const isBouquet = !isHamper && !isBox;
  const targetLabel = isBox ? 'kado' : isHamper ? 'hampers' : 'buket';
  const targetLabelCap = isBox ? 'Kado' : isHamper ? 'Hampers' : 'Buket';

  const wrapList = isBox
    ? GIFT_BOX_WRAPPINGS
    : isHamper
      ? HAMPERS_WRAPPINGS
      : BOUQUET_WRAPPINGS;
  const activeWrap =
    (selectedWrapping && wrapList.find((w) => w.id === selectedWrapping.id)) ||
    wrapList[0];
  const selectedItem = placedItems.find((i) => i.id === activeItemId) || null;
  const selectedIndex = selectedItem ? placedItems.findIndex((i) => i.id === selectedItem.id) : -1;

  const handleDragOver = (e: React.DragEvent) => {
    if (readOnly) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e: React.DragEvent) => {
    if (readOnly) return;
    e.preventDefault();
    const dataStr = e.dataTransfer.getData('application/json');
    if (!dataStr || !canvasRef.current) return;

    try {
      const comp = JSON.parse(dataStr);
      const rect = canvasRef.current.getBoundingClientRect();
      const dropX = ((e.clientX - rect.left) / rect.width) * 100;
      const dropY = ((e.clientY - rect.top) / rect.height) * 100;

      const clampedX = Math.max(12, Math.min(88, dropX));
      const clampedY = Math.max(12, Math.min(80, dropY));

      const currentCount = placedItems.filter((i) => i.componentId === comp.id).length;
      if (comp.stock !== null && comp.stock !== undefined && currentCount >= comp.stock) {
        alert(`Stok ${comp.name} sudah mencapai batas (${comp.stock} pcs).`);
        return;
      }

      const newItem: PlacedCanvasItem = {
        id: `placed-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        componentId: comp.id,
        name: comp.name,
        kind: comp.kind,
        price: comp.price,
        unitSize: comp.unit_size,
        image: comp.image,
        x: Math.round(clampedX),
        y: Math.round(clampedY),
        rotation: Math.round((Math.random() - 0.5) * 16),
        scale: 1,
        crop: { ...DEFAULT_CROP },
        cornerRadius: 0,
      };

      onItemsChange([...placedItems, newItem]);
      setActiveItemId(newItem.id);
    } catch (err) {
      console.error('Drop parse error', err);
    }
  };

  // Pointer drag inside canvas (Move, Corner Resize, or Edge Crop)
  const handlePointerDownItem = (e: React.PointerEvent, item: PlacedCanvasItem) => {
    if (readOnly) return;
    // In eraser mode on the active item, pointer draws on EraserCanvasSurface instead of moving
    if (editorTab === 'eraser' && activeItemId === item.id) return;

    e.stopPropagation();
    if (activeItemId !== item.id && editorTab === 'eraser') {
      setEditorTab('transform');
    }
    setActiveItemId(item.id);
    setDraggingItemId(item.id);

    if (canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const itemPxX = (item.x / 100) * rect.width;
      const itemPxY = (item.y / 100) * rect.height;
      setDragOffset({
        x: e.clientX - rect.left - itemPxX,
        y: e.clientY - rect.top - itemPxY,
      });
    }
  };

  const handleStartResize = (e: React.PointerEvent, item: PlacedCanvasItem) => {
    e.stopPropagation();
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const centerX = rect.left + (item.x / 100) * rect.width;
    const centerY = rect.top + (item.y / 100) * rect.height;
    setResizeDrag({
      itemId: item.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startScale: item.scale ?? 1,
      centerX,
      centerY,
    });
  };

  const handleStartCropHandle = (
    e: React.PointerEvent,
    item: PlacedCanvasItem,
    edge: 'top' | 'bottom' | 'left' | 'right'
  ) => {
    e.stopPropagation();
    const boxEl = (e.currentTarget as HTMLElement).parentElement;
    const boxRect = boxEl?.getBoundingClientRect();
    setCropDrag({
      itemId: item.id,
      edge,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startCrop: item.crop ? { ...item.crop } : { ...DEFAULT_CROP },
      boxWidth: boxRect?.width || 100,
      boxHeight: boxRect?.height || 130,
    });
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (readOnly) return;

    // 1. Corner Resize Drag
    if (resizeDrag) {
      const startDist = Math.max(12, Math.hypot(resizeDrag.startClientX - resizeDrag.centerX, resizeDrag.startClientY - resizeDrag.centerY));
      const curDist = Math.max(8, Math.hypot(e.clientX - resizeDrag.centerX, e.clientY - resizeDrag.centerY));
      const nextScale = Math.max(0.3, Math.min(2.8, Math.round(resizeDrag.startScale * (curDist / startDist) * 100) / 100));
      onItemsChange(
        placedItems.map((item) => (item.id === resizeDrag.itemId ? { ...item, scale: nextScale } : item))
      );
      return;
    }

    // 2. Interactive Edge Crop Drag
    if (cropDrag) {
      const dxPct = ((e.clientX - cropDrag.startClientX) / cropDrag.boxWidth) * 100;
      const dyPct = ((e.clientY - cropDrag.startClientY) / cropDrag.boxHeight) * 100;
      const nextCrop = { ...cropDrag.startCrop };

      if (cropDrag.edge === 'top') {
        nextCrop.top = Math.max(0, Math.min(45, Math.round(cropDrag.startCrop.top + dyPct)));
      } else if (cropDrag.edge === 'bottom') {
        nextCrop.bottom = Math.max(0, Math.min(45, Math.round(cropDrag.startCrop.bottom - dyPct)));
      } else if (cropDrag.edge === 'left') {
        nextCrop.left = Math.max(0, Math.min(40, Math.round(cropDrag.startCrop.left + dxPct)));
      } else if (cropDrag.edge === 'right') {
        nextCrop.right = Math.max(0, Math.min(40, Math.round(cropDrag.startCrop.right - dxPct)));
      }

      onItemsChange(
        placedItems.map((item) => (item.id === cropDrag.itemId ? { ...item, crop: nextCrop } : item))
      );
      return;
    }

    // 3. Move Drag
    if (!draggingItemId || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = e.clientX - rect.left - dragOffset.x;
    const clientY = e.clientY - rect.top - dragOffset.y;

    const newX = Math.max(8, Math.min(92, (clientX / rect.width) * 100));
    const newY = Math.max(8, Math.min(86, (clientY / rect.height) * 100));

    onItemsChange(
      placedItems.map((item) =>
        item.id === draggingItemId ? { ...item, x: Math.round(newX * 10) / 10, y: Math.round(newY * 10) / 10 } : item
      )
    );
  };

  const handlePointerUp = () => {
    setDraggingItemId(null);
    setResizeDrag(null);
    setCropDrag(null);
  };

  const updateItemById = (id: string, patch: Partial<PlacedCanvasItem>) => {
    onItemsChange(placedItems.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const updateSelectedItem = (patch: Partial<PlacedCanvasItem>) => {
    if (!activeItemId) return;
    updateItemById(activeItemId, patch);
  };

  const updateSelectedCrop = (cropPatch: Partial<CropInsets>) => {
    if (!selectedItem) return;
    const currentCrop = selectedItem.crop || DEFAULT_CROP;
    updateSelectedItem({
      crop: {
        ...currentCrop,
        ...cropPatch,
      },
    });
  };

  const commitErasedImage = (itemId: string, prevErased: string | undefined, nextDataUrl: string) => {
    setEraserHistory((prev) => ({
      ...prev,
      [itemId]: [...(prev[itemId] || []), prevErased],
    }));
    updateItemById(itemId, { erasedImage: nextDataUrl });
  };

  const handleUndoEraser = (itemId: string) => {
    const stack = eraserHistory[itemId] || [];
    if (stack.length === 0) return;
    const prevValue = stack[stack.length - 1];
    setEraserHistory((prev) => ({
      ...prev,
      [itemId]: stack.slice(0, -1),
    }));
    updateItemById(itemId, { erasedImage: prevValue });
  };

  const handleResetEraser = (itemId: string, curErased?: string) => {
    if (!curErased) return;
    setEraserHistory((prev) => ({
      ...prev,
      [itemId]: [...(prev[itemId] || []), curErased],
    }));
    updateItemById(itemId, { erasedImage: undefined });
  };

  // Layering (Tumpuk / Z-index)
  const moveLayer = (direction: 'up' | 'down' | 'front' | 'back') => {
    if (selectedIndex === -1) return;
    const next = [...placedItems];
    const [target] = next.splice(selectedIndex, 1);

    if (direction === 'up') {
      next.splice(Math.min(next.length, selectedIndex + 1), 0, target);
    } else if (direction === 'down') {
      next.splice(Math.max(0, selectedIndex - 1), 0, target);
    } else if (direction === 'front') {
      next.push(target);
    } else {
      next.unshift(target);
    }
    onItemsChange(next);
  };

  const handleRemoveItem = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    onItemsChange(placedItems.filter((item) => item.id !== id));
    if (activeItemId === id) setActiveItemId(null);
  };

  const handleClearAll = () => {
    onItemsChange([]);
    setActiveItemId(null);
    setActiveLayout(null);
  };

  // Bouquet Layout Presets ("Buat Layout")
  const applyLayout = (layout: BouquetLayoutType) => {
    if (placedItems.length === 0) return;
    setActiveLayout(layout);
    const total = placedItems.length;

    const arranged = placedItems.map((item, idx) => {
      const progress = total === 1 ? 0.5 : idx / (total - 1);

      if (layout === 'fan') {
        const angle = (progress - 0.5) * Math.PI * 0.78;
        const radius = 24;
        const x = 50 + Math.sin(angle) * radius;
        const y = 44 - Math.cos(angle) * (radius * 0.65) + (idx % 2 === 0 ? 0 : 7);
        const rotation = Math.round((progress - 0.5) * 38);
        return { ...item, x: Math.round(x), y: Math.round(y), rotation, scale: 1.0 };
      }

      if (layout === 'round') {
        if (idx === 0 && total >= 3) {
          return { ...item, x: 50, y: 36, rotation: 0, scale: 1.15 };
        }
        const ringIdx = total >= 3 ? idx - 1 : idx;
        const ringTotal = total >= 3 ? total - 1 : total;
        const theta = (ringIdx / Math.max(1, ringTotal)) * Math.PI * 2 - Math.PI / 2;
        const rx = total > 6 ? 19 : 15;
        const ry = total > 6 ? 14 : 11;
        return {
          ...item,
          x: Math.round(50 + Math.cos(theta) * rx),
          y: Math.round(37 + Math.sin(theta) * ry),
          rotation: Math.round(Math.cos(theta) * 18),
          scale: 1.0,
        };
      }

      if (layout === 'cascade') {
        const colOffset = idx % 2 === 0 ? -1 : 1;
        const spread = total === 1 ? 0 : colOffset * (8 + (idx % 3) * 5);
        const y = 20 + progress * 34;
        return {
          ...item,
          x: Math.round(50 + spread),
          y: Math.round(y),
          rotation: colOffset * 12,
          scale: idx === 0 ? 1.15 : 0.95,
        };
      }

      if (layout === 'symmetric') {
        const cols = Math.min(4, Math.max(2, Math.ceil(Math.sqrt(total))));
        const row = Math.floor(idx / cols);
        const col = idx % cols;
        const itemsInRow = Math.min(cols, total - row * cols);
        const xSpacing = 14;
        const startX = 50 - ((itemsInRow - 1) * xSpacing) / 2;
        return {
          ...item,
          x: Math.round(startX + col * xSpacing),
          y: Math.round(25 + row * 15),
          rotation: 0,
          scale: 1.0,
        };
      }

      const t = (idx / Math.max(1, total)) * Math.PI * 2;
      const hx = 16 * Math.pow(Math.sin(t), 3);
      const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      return {
        ...item,
        x: Math.round(50 + hx * 1.15),
        y: Math.round(36 + hy * 0.85),
        rotation: Math.round(hx * 1.1),
        scale: 0.95,
      };
    });

    onItemsChange(arranged);
  };

  const layoutOptions: { id: BouquetLayoutType; label: string }[] = [
    { id: 'fan', label: 'Kipas Mekar' },
    { id: 'round', label: 'Bulat Klasik' },
    { id: 'cascade', label: 'Bertingkat' },
    { id: 'symmetric', label: 'Simetris' },
    { id: 'heart', label: 'Hati' },
  ];

  const currentCrop = selectedItem?.crop || DEFAULT_CROP;
  const currentRadius = selectedItem?.cornerRadius ?? 0;
  const currentScale = selectedItem?.scale ?? 1;

  return (
    <div className="space-y-4">
      {/* Top Bar: Header & Canvas Zoom */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-bold text-slate-800 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-rose-500" />
            Studio Kanvas {targetLabelCap} ({placedItems.length} item)
          </span>
          {(isBouquet || isBox || isHamper) && (
            <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 text-[10px] font-semibold">
              {activeWrap.name}
            </span>
          )}
        </div>

        {!readOnly && (
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center bg-slate-100 rounded-lg p-0.5 border border-slate-200">
              <button
                type="button"
                onClick={() => setCanvasZoom((z) => Math.max(0.75, Math.round((z - 0.15) * 100) / 100))}
                className="p-1 text-slate-600 hover:text-rose-600 hover:bg-white rounded-md transition-colors"
                title="Perkecil Kanvas (Zoom Out)"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCanvasZoom(1)}
                className="px-1.5 text-[10px] font-bold text-slate-700 hover:text-rose-600"
                title="Reset Zoom Kanvas 100%"
              >
                {Math.round(canvasZoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setCanvasZoom((z) => Math.min(1.75, Math.round((z + 0.15) * 100) / 100))}
                className="p-1 text-slate-600 hover:text-rose-600 hover:bg-white rounded-md transition-colors"
                title="Perbesar Kanvas (Zoom In)"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowGrid((g) => !g)}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border transition-colors ${
                showGrid
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
              title="Tampilkan Garis Panduan Layout"
            >
              <Grid className="w-3 h-3" />
              Grid
            </button>

            {(isBouquet || isBox || isHamper) && (
              <button
                type="button"
                onClick={() => setFrontPocketEnabled((p) => !p)}
                className={`px-2 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 border transition-colors ${
                  frontPocketEnabled
                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
                title={
                  isBox
                    ? 'Tampilkan dinding depan kotak menutupi bagian bawah isi kado'
                    : isHamper
                      ? 'Tampilkan dinding depan keranjang menutupi bagian bawah isi hampers'
                      : 'Tampilkan lapisan depan wrapping menutupi pangkal tangkai'
                }
              >
                {frontPocketEnabled ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                {isBox || isHamper ? 'Dinding Depan' : 'Saku Depan'}
              </button>
            )}

            {placedItems.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-semibold transition-colors"
              >
                Kosongkan
              </button>
            )}
          </div>
        )}
      </div>

      {/* Layout Presets Bar ("Buat Layout") */}
      {!readOnly && placedItems.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-50 p-2 rounded-xl border border-slate-200/80">
          <span className="text-[11px] font-bold text-slate-500 inline-flex items-center gap-1 px-1.5">
            <LayoutGrid className="w-3.5 h-3.5 text-rose-500" />
            Buat Layout:
          </span>
          {layoutOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => applyLayout(opt.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                activeLayout === opt.id
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:border-rose-300 hover:text-rose-600'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      {/* Live Wrapping Quick Switcher Strip (Buket 10 / Kotak Kado 5 / Hampers 5) */}
      {!readOnly && (isBouquet || isBox || isHamper) && onSelectWrapping && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
            <span className="font-bold text-slate-700">
              {isBox
                ? `Pilih Model Kotak Kado HD (${wrapList.length} Mode Bisa Diisi):`
                : isHamper
                  ? `Pilih Keranjang Hampers HD (${wrapList.length} Model Bisa Diisi):`
                  : `Pilih Gaya Wrapping HD (${wrapList.length} Mode Real-Live):`}
            </span>
            <span className="text-slate-400">{activeWrap.subtitle}</span>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {wrapList.map((wrap) => {
              const isSelected = activeWrap.id === wrap.id;
              return (
                <button
                  key={wrap.id}
                  type="button"
                  onClick={() => onSelectWrapping(wrap)}
                  className={`p-1.5 rounded-xl border text-center transition-all flex flex-col items-center gap-1 ${
                    isSelected
                      ? 'border-rose-500 bg-rose-50/70 ring-2 ring-rose-500/20 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="w-full aspect-square rounded-lg bg-slate-50 overflow-hidden flex items-center justify-center p-1">
                    <img src={wrap.image} alt={wrap.name} className="w-full h-full object-contain" />
                  </div>
                  <span className="text-[10px] font-bold text-slate-800 leading-tight line-clamp-1">
                    {wrap.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Scrollable Zoom Viewport */}
      <div className="w-full overflow-auto rounded-3xl border-2 border-dashed border-rose-200/90 bg-gradient-to-b from-rose-50/50 via-white to-amber-50/30 shadow-inner">
        <div
          ref={canvasRef}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onClick={() => {
            setActiveItemId(null);
            if (editorTab === 'eraser') {
              setEditorTab('transform');
            }
          }}
          style={{
            transform: `scale(${canvasZoom})`,
            transformOrigin: 'top center',
          }}
          className="relative w-full aspect-[4/3] sm:aspect-[16/12] select-none touch-none cursor-crosshair transition-transform duration-150"
        >
          {showGrid && (
            <div
              className="absolute inset-0 pointer-events-none z-[2] opacity-40"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(244,63,94,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(244,63,94,0.18) 1px, transparent 1px)',
                backgroundSize: '10% 10%',
              }}
            >
              <div className="absolute inset-y-0 left-1/2 w-px bg-rose-400/60" />
              <div className="absolute inset-x-0 top-1/2 h-px bg-rose-400/60" />
            </div>
          )}

          {editorTab === 'eraser' && selectedItem && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute top-3 inset-x-0 flex justify-center z-[75] pointer-events-none px-3"
            >
              <div className="pointer-events-auto inline-flex items-center gap-2 bg-emerald-900/90 text-white text-[11px] font-semibold px-3 py-1.5 rounded-full shadow-lg backdrop-blur-xs">
                <span>Mode Eraser Aktif ({selectedItem.name})</span>
                <button
                  type="button"
                  onClick={() => setEditorTab('transform')}
                  className="px-2.5 py-0.5 rounded-full bg-white text-emerald-900 font-bold hover:bg-emerald-50 transition-colors"
                >
                  Lepas Eraser ✓
                </button>
              </div>
            </div>
          )}

          {placedItems.length === 0 && (
            <div className="absolute inset-x-0 top-4 flex justify-center pointer-events-none z-[3]">
              <p className="text-[11px] font-semibold text-rose-500/80 bg-white/85 px-3.5 py-1 rounded-full shadow-xs border border-rose-100">
                Seret (drag) item dari bawah atau klik &ldquo;+ Pasang&rdquo; untuk merangkai {targetLabel}
              </p>
            </div>
          )}

          {/* BACK LAYER: Realistic Bouquet Wrapping / Hamper / Box */}
          <div className="absolute inset-0 pointer-events-none flex items-end justify-center z-[1]">
            {isHamper || isBox ? (
              <div className="relative h-[92%] aspect-square max-w-full flex items-end justify-center pb-1">
                <img
                  src={activeWrap.image}
                  alt={activeWrap.name}
                  draggable={false}
                  className="h-full w-full object-contain object-bottom drop-shadow-xl"
                />
              </div>
            ) : (
              <div className="relative h-[86%] w-[78%] sm:w-[64%] flex items-end justify-center pb-1">
                <img
                  src={activeWrap.image}
                  alt={activeWrap.name}
                  draggable={false}
                  className="h-full w-full object-contain object-bottom drop-shadow-xl"
                />
              </div>
            )}
          </div>

          {/* MIDDLE LAYER: Placed Flowers & Add-ons */}
          {placedItems.map((item, idx) => {
            const isSelected = !readOnly && activeItemId === item.id;
            const crop = item.crop || DEFAULT_CROP;
            const radius = item.cornerRadius ?? 0;
            const itemScale = item.scale ?? 1;
            const displayImage = item.erasedImage || item.image;
            const isEraserActiveHere = isSelected && editorTab === 'eraser' && Boolean(item.image);
            const isCropActiveHere = isSelected && editorTab === 'crop';

            return (
              <div
                key={item.id}
                onPointerDown={(e) => handlePointerDownItem(e, item)}
                onClick={(e) => {
                  e.stopPropagation();
                  if (!readOnly) {
                    if (activeItemId !== item.id && editorTab === 'eraser') {
                      setEditorTab('transform');
                    }
                    setActiveItemId(item.id);
                  }
                }}
                style={{
                  left: `${item.x}%`,
                  top: `${item.y}%`,
                  zIndex: isSelected && editorTab === 'eraser' ? 58 : 10 + idx,
                  transform: `translate(-50%, -50%) rotate(${item.rotation}deg) scale(${itemScale})`,
                }}
                className={`absolute ${
                  readOnly ? '' : isEraserActiveHere ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
                } group`}
              >
                <div
                  className={`relative w-20 h-28 sm:w-24 sm:h-32 flex items-center justify-center transition-shadow ${
                    isSelected
                      ? isEraserActiveHere
                        ? 'ring-2 ring-emerald-500 ring-offset-2 ring-offset-transparent rounded-xl bg-emerald-500/5'
                        : 'ring-2 ring-rose-500 ring-offset-2 ring-offset-transparent rounded-xl bg-rose-500/5'
                      : ''
                  }`}
                >
                  {isEraserActiveHere && item.image ? (
                    <EraserCanvasSurface
                      originalSrc={item.image}
                      currentSrc={displayImage || item.image}
                      brushSize={eraserBrushSize}
                      mode={eraserMode}
                      crop={crop}
                      cornerRadius={radius}
                      onCommitDataUrl={(url) => commitErasedImage(item.id, item.erasedImage, url)}
                      className="w-full h-full"
                    />
                  ) : displayImage ? (
                    <img
                      src={displayImage}
                      alt={item.name}
                      draggable={false}
                      style={{
                        clipPath: `inset(${crop.top}% ${crop.right}% ${crop.bottom}% ${crop.left}% round ${radius}%)`,
                      }}
                      className="w-full h-full object-contain pointer-events-none drop-shadow-md"
                    />
                  ) : (
                    <div
                      style={{ borderRadius: `${radius}%` }}
                      className="w-14 h-14 rounded-full bg-white/90 shadow-md flex items-center justify-center text-3xl"
                    >
                      🌸
                    </div>
                  )}

                  {/* DIRECT INTERACTIVE CROP HANDLES ON FLOWER */}
                  {isCropActiveHere && (
                    <div
                      className="absolute border-2 border-dashed border-amber-400 pointer-events-none"
                      style={{
                        top: `${crop.top}%`,
                        right: `${crop.right}%`,
                        bottom: `${crop.bottom}%`,
                        left: `${crop.left}%`,
                        borderRadius: `${radius}%`,
                      }}
                    >
                      <div
                        onPointerDown={(e) => handleStartCropHandle(e, item, 'top')}
                        className="pointer-events-auto absolute -top-1.5 left-1/2 -translate-x-1/2 w-7 h-2.5 bg-amber-400 border border-white rounded-full cursor-ns-resize shadow-sm"
                        title="Geser crop atas"
                      />
                      <div
                        onPointerDown={(e) => handleStartCropHandle(e, item, 'bottom')}
                        className="pointer-events-auto absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-7 h-2.5 bg-amber-400 border border-white rounded-full cursor-ns-resize shadow-sm"
                        title="Geser crop bawah"
                      />
                      <div
                        onPointerDown={(e) => handleStartCropHandle(e, item, 'left')}
                        className="pointer-events-auto absolute top-1/2 -left-1.5 -translate-y-1/2 w-2.5 h-7 bg-amber-400 border border-white rounded-full cursor-ew-resize shadow-sm"
                        title="Geser crop kiri"
                      />
                      <div
                        onPointerDown={(e) => handleStartCropHandle(e, item, 'right')}
                        className="pointer-events-auto absolute top-1/2 -right-1.5 -translate-y-1/2 w-2.5 h-7 bg-amber-400 border border-white rounded-full cursor-ew-resize shadow-sm"
                        title="Geser crop kanan"
                      />
                    </div>
                  )}

                  {/* DIRECT CORNER RESIZE HANDLES (PERBESAR / PERKECIL) */}
                  {isSelected && !isEraserActiveHere && (
                    <>
                      <div
                        onPointerDown={(e) => handleStartResize(e, item)}
                        className="absolute -top-1.5 -left-1.5 w-3.5 h-3.5 bg-white border-2 border-rose-600 rounded-sm cursor-nwse-resize shadow-md z-[61]"
                        title="Tarik untuk perbesar / perkecil"
                      />
                      <div
                        onPointerDown={(e) => handleStartResize(e, item)}
                        className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-white border-2 border-rose-600 rounded-sm cursor-nesw-resize shadow-md z-[61]"
                        title="Tarik untuk perbesar / perkecil"
                      />
                      <div
                        onPointerDown={(e) => handleStartResize(e, item)}
                        className="absolute -bottom-1.5 -left-1.5 w-3.5 h-3.5 bg-white border-2 border-rose-600 rounded-sm cursor-nesw-resize shadow-md z-[61]"
                        title="Tarik untuk perbesar / perkecil"
                      />
                      <div
                        onPointerDown={(e) => handleStartResize(e, item)}
                        className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-white border-2 border-rose-600 rounded-sm cursor-nwse-resize shadow-md z-[61]"
                        title="Tarik untuk perbesar / perkecil"
                      />
                    </>
                  )}

                  {/* Quick Hover/Selected Floating Mini Actions (Perkecil, Perbesar, Putar, Eraser, Crop, Hapus) */}
                  {!readOnly && (
                    <div
                      onPointerDown={(e) => e.stopPropagation()}
                      className={`absolute -top-7 left-1/2 -translate-x-1/2 flex items-center gap-0.5 bg-slate-900/90 px-1.5 py-0.5 rounded-full shadow-lg ${
                        isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      } transition-opacity z-[70] whitespace-nowrap`}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveItemId(item.id);
                          updateItemById(item.id, {
                            scale: Math.max(0.3, Math.round(((item.scale ?? 1) - 0.15) * 100) / 100),
                          });
                        }}
                        className="w-5 h-5 rounded-full text-white flex items-center justify-center hover:bg-slate-700"
                        title="Perkecil bunga"
                      >
                        <ZoomOut className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveItemId(item.id);
                          updateItemById(item.id, {
                            scale: Math.min(2.8, Math.round(((item.scale ?? 1) + 0.15) * 100) / 100),
                          });
                        }}
                        className="w-5 h-5 rounded-full text-white flex items-center justify-center hover:bg-slate-700"
                        title="Perbesar bunga"
                      >
                        <ZoomIn className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveItemId(item.id);
                          updateItemById(item.id, {
                            rotation: ((item.rotation + 20 + 180) % 360) - 180,
                          });
                        }}
                        className="w-5 h-5 rounded-full text-white flex items-center justify-center hover:bg-slate-700"
                        title="Putar +20°"
                      >
                        <RotateCw className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveItemId(item.id);
                          setEditorTab((prev) => (prev === 'crop' && activeItemId === item.id ? 'transform' : 'crop'));
                        }}
                        className={`w-5 h-5 rounded-full flex items-center justify-center ${
                          isCropActiveHere ? 'bg-amber-500 text-white' : 'text-white hover:bg-slate-700'
                        }`}
                        title={isCropActiveHere ? 'Matikan Mode Crop' : 'Crop & Sudut Tumpul'}
                      >
                        <Crop className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveItemId(item.id);
                          setEditorTab((prev) => (prev === 'eraser' && activeItemId === item.id ? 'transform' : 'eraser'));
                        }}
                        className={`w-5 h-5 rounded-full flex items-center justify-center ${
                          isEraserActiveHere ? 'bg-emerald-500 text-white' : 'text-white hover:bg-slate-700'
                        }`}
                        title={isEraserActiveHere ? 'Lepas Mode Eraser' : 'Eraser (Hapus bagian gambar)'}
                      >
                        <Eraser className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => handleRemoveItem(item.id, e)}
                        className="w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center hover:bg-rose-700 ml-0.5"
                        title="Hapus"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* FRONT POCKET / BOX & HAMPER FRONT WALL LAYER */}
          {(isBouquet || isBox || isHamper) && frontPocketEnabled && (
            <div className="absolute inset-0 pointer-events-none flex items-end justify-center z-[55]">
              <div
                className={`relative flex items-end justify-center pb-1 ${
                  isBox || isHamper
                    ? 'h-[92%] aspect-square max-w-full'
                    : 'h-[86%] w-[78%] sm:w-[64%]'
                }`}
              >
                <img
                  src={activeWrap.image}
                  alt=""
                  aria-hidden="true"
                  draggable={false}
                  style={{
                    clipPath: isBox
                      ? 'polygon(0% 62.5%, 100% 62.5%, 100% 100%, 0% 100%)'
                      : isHamper
                        ? 'polygon(0% 59%, 50% 62.5%, 100% 59%, 100% 100%, 0% 100%)'
                        : 'polygon(0% 56%, 50% 66%, 100% 56%, 100% 100%, 0% 100%)',
                  }}
                  className="h-full w-full object-contain object-bottom drop-shadow-md"
                />
              </div>
            </div>
          )}

          {variant && (
            <div className="absolute bottom-2 left-3 z-[56] pointer-events-none">
              <span className="px-2.5 py-0.5 rounded-full bg-slate-900/75 text-white text-[10px] font-semibold tracking-wide backdrop-blur-xs">
                {boxType?.name} • {variant.name}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* SELECTED ITEM STUDIO EDITOR PANEL */}
      {!readOnly && selectedItem && (
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2.5">
              {(selectedItem.erasedImage || selectedItem.image) && (
                <img
                  src={selectedItem.erasedImage || selectedItem.image}
                  alt={selectedItem.name}
                  className="w-9 h-9 rounded-lg object-contain bg-white border border-slate-200 p-0.5"
                />
              )}
              <div>
                <h4 className="text-xs font-extrabold text-slate-900">{selectedItem.name}</h4>
                <span className="text-[10px] text-slate-500">
                  Lapisan {selectedIndex + 1}/{placedItems.length} • Ukuran {Math.round(currentScale * 100)}% • Sudut{' '}
                  {Math.round(selectedItem.rotation)}°
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              {onDuplicateItem && (
                <button
                  type="button"
                  onClick={() => onDuplicateItem(selectedItem)}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-rose-300 text-slate-700 text-[11px] font-semibold inline-flex items-center gap-1"
                  title="Duplikat item ini"
                >
                  <Copy className="w-3 h-3" />
                  Duplikat
                </button>
              )}
              <button
                type="button"
                onClick={() => handleRemoveItem(selectedItem.id)}
                className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold inline-flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" />
                Hapus
              </button>
            </div>
          </div>

          {/* Editor Tabs */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setEditorTab('transform')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                editorTab === 'transform'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Perbesar/Perkecil & Rotasi
            </button>
            <button
              type="button"
              onClick={() => setEditorTab('crop')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                editorTab === 'crop'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Crop className="w-3.5 h-3.5" />
              Crop & Sudut Tumpul
            </button>
            <button
              type="button"
              onClick={() => setEditorTab((prev) => (prev === 'eraser' ? 'transform' : 'eraser'))}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                editorTab === 'eraser'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" />
              {editorTab === 'eraser' ? 'Lepas Eraser ✓' : 'Eraser (Penghapus)'}
            </button>
            <button
              type="button"
              onClick={() => setEditorTab('layer')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                editorTab === 'layer'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Urutan Tumpuk
            </button>
          </div>

          {/* TAB 1: PERBESAR / PERKECIL & ROTASI */}
          {editorTab === 'transform' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700 flex items-center gap-1">
                    <ZoomIn className="w-3.5 h-3.5 text-rose-500" />
                    Perbesar / Perkecil Bunga
                  </span>
                  <span className="font-mono font-bold text-rose-600">{Math.round(currentScale * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={2.8}
                  step={0.05}
                  value={currentScale}
                  onChange={(e) => updateSelectedItem({ scale: Number(e.target.value) })}
                  className="w-full accent-rose-600"
                />
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedItem({ scale: Math.max(0.3, Math.round((currentScale - 0.15) * 100) / 100) })
                    }
                    className="flex-1 py-1 rounded-md bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700 inline-flex items-center justify-center gap-1"
                  >
                    <ZoomOut className="w-3 h-3" /> Perkecil
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelectedItem({ scale: 1 })}
                    className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700"
                  >
                    100%
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedItem({ scale: Math.min(2.8, Math.round((currentScale + 0.15) * 100) / 100) })
                    }
                    className="flex-1 py-1 rounded-md bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700 inline-flex items-center justify-center gap-1"
                  >
                    <ZoomIn className="w-3 h-3" /> Perbesar
                  </button>
                </div>
                <p className="text-[10px] text-slate-400">
                  Tips: Anda juga bisa menarik kotak sudut pada bunga di kanvas untuk memperbesar/memperkecil.
                </p>
              </div>

              <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700 flex items-center gap-1">
                    <RotateCw className="w-3.5 h-3.5 text-rose-500" />
                    Rotasi Sudut
                  </span>
                  <span className="font-mono font-bold text-rose-600">{Math.round(selectedItem.rotation)}°</span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={selectedItem.rotation}
                  onChange={(e) => updateSelectedItem({ rotation: Number(e.target.value) })}
                  className="w-full accent-rose-600"
                />
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateSelectedItem({ rotation: Math.max(-180, selectedItem.rotation - 15) })}
                    className="flex-1 py-1 rounded-md bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700 inline-flex items-center justify-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> -15°
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelectedItem({ rotation: 0 })}
                    className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700"
                  >
                    0°
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelectedItem({ rotation: Math.min(180, selectedItem.rotation + 15) })}
                    className="flex-1 py-1 rounded-md bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700 inline-flex items-center justify-center gap-1"
                  >
                    <RotateCw className="w-3 h-3" /> +15°
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: CROP & SUDUT TUMPUL */}
          {editorTab === 'crop' && (
            <div className="space-y-3 text-xs bg-white p-4 rounded-xl border border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-700">
                  Preset Crop (atau tarik garis kuning langsung di bunga):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedItem({ crop: { top: 0, right: 0, bottom: 0, left: 0 }, cornerRadius: 0 })
                    }
                    className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700"
                  >
                    Full (Reset)
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelectedItem({ crop: { top: 5, right: 12, bottom: 40, left: 12 } })}
                    className="px-2.5 py-1 rounded-md bg-amber-50 hover:bg-amber-100 font-semibold text-amber-800 border border-amber-200"
                  >
                    Fokus Kelopak
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelectedItem({ crop: { top: 0, right: 5, bottom: 24, left: 5 } })}
                    className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700"
                  >
                    Potong Tangkai
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateSelectedItem({ crop: { top: 12, right: 15, bottom: 12, left: 15 }, cornerRadius: 24 })
                    }
                    className="px-2.5 py-1 rounded-md bg-rose-50 hover:bg-rose-100 font-semibold text-rose-700 border border-rose-200"
                  >
                    Crop Tumpul
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                <div>
                  <div className="flex justify-between mb-1 text-[11px] font-semibold text-slate-600">
                    <span>Crop Atas</span>
                    <span>{currentCrop.top}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={45}
                    value={currentCrop.top}
                    onChange={(e) => updateSelectedCrop({ top: Number(e.target.value) })}
                    className="w-full accent-rose-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between mb-1 text-[11px] font-semibold text-slate-600">
                    <span>Crop Bawah</span>
                    <span>{currentCrop.bottom}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={45}
                    value={currentCrop.bottom}
                    onChange={(e) => updateSelectedCrop({ bottom: Number(e.target.value) })}
                    className="w-full accent-rose-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between mb-1 text-[11px] font-semibold text-slate-600">
                    <span>Crop Kiri</span>
                    <span>{currentCrop.left}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    value={currentCrop.left}
                    onChange={(e) => updateSelectedCrop({ left: Number(e.target.value) })}
                    className="w-full accent-rose-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between mb-1 text-[11px] font-semibold text-slate-600">
                    <span>Crop Kanan</span>
                    <span>{currentCrop.right}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    value={currentCrop.right}
                    onChange={(e) => updateSelectedCrop({ right: Number(e.target.value) })}
                    className="w-full accent-rose-600"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1">
                  <div className="flex justify-between mb-1 text-[11px] font-semibold text-slate-700">
                    <span>Sudut Tumpul (Kelembutan Tepian)</span>
                    <span className="font-mono text-rose-600">{currentRadius}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    value={currentRadius}
                    onChange={(e) => updateSelectedItem({ cornerRadius: Number(e.target.value) })}
                    className="w-full accent-rose-600"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateSelectedItem({ cornerRadius: 0 })}
                    className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700"
                  >
                    Tajam
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelectedItem({ cornerRadius: 20 })}
                    className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700"
                  >
                    Tumpul
                  </button>
                  <button
                    type="button"
                    onClick={() => updateSelectedItem({ cornerRadius: 50 })}
                    className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 font-semibold text-slate-700"
                  >
                    Bulat
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: ERASER (PENGHAPUS) */}
          {editorTab === 'eraser' && (
            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-4 text-xs">
              {selectedItem.image ? (
                <div className="grid grid-cols-1 md:grid-cols-[210px_1fr] gap-4 items-center">
                  {/* Zoomed Studio Eraser Pad */}
                  <div className="mx-auto w-[195px] h-[260px] rounded-2xl border-2 border-emerald-200 overflow-hidden shadow-inner">
                    <EraserCanvasSurface
                      originalSrc={selectedItem.image}
                      currentSrc={selectedItem.erasedImage || selectedItem.image}
                      brushSize={eraserBrushSize}
                      mode={eraserMode}
                      crop={currentCrop}
                      cornerRadius={currentRadius}
                      onCommitDataUrl={(url) =>
                        commitErasedImage(selectedItem.id, selectedItem.erasedImage, url)
                      }
                      className="w-full h-full"
                      showCheckerboard
                    />
                  </div>

                  {/* Eraser Tools */}
                  <div className="space-y-3">
                    <div>
                      <h5 className="font-bold text-slate-800">Penghapus Detail Bunga (Eraser)</h5>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Usap langsung di kotak kiri atau langsung pada gambar di kanvas {targetLabel} untuk menghapus bagian yang tidak diinginkan.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setEraserMode('erase')}
                        className={`px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1.5 border transition-colors ${
                          eraserMode === 'erase'
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <Eraser className="w-3.5 h-3.5" />
                        Mode Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setEraserMode('restore')}
                        className={`px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1.5 border transition-colors ${
                          eraserMode === 'restore'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        <Paintbrush className="w-3.5 h-3.5" />
                        Mode Pulihkan
                      </button>
                    </div>

                    <div>
                      <div className="flex justify-between mb-1 text-[11px] font-semibold text-slate-700">
                        <span>Ukuran Kuas</span>
                        <span className="font-mono text-emerald-700">{eraserBrushSize} px</span>
                      </div>
                      <input
                        type="range"
                        min={6}
                        max={64}
                        value={eraserBrushSize}
                        onChange={(e) => setEraserBrushSize(Number(e.target.value))}
                        className="w-full accent-emerald-600"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={(eraserHistory[selectedItem.id]?.length || 0) === 0}
                        onClick={() => handleUndoEraser(selectedItem.id)}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 font-semibold text-slate-700 inline-flex items-center gap-1"
                      >
                        <Undo2 className="w-3.5 h-3.5" />
                        Undo Hapus
                      </button>
                      <button
                        type="button"
                        disabled={!selectedItem.erasedImage}
                        onClick={() => handleResetEraser(selectedItem.id, selectedItem.erasedImage)}
                        className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 disabled:opacity-40 font-semibold text-amber-800 border border-amber-200 inline-flex items-center gap-1"
                      >
                        <ResetIcon className="w-3.5 h-3.5" />
                        Reset Gambar Asli
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditorTab('transform')}
                        className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 font-semibold text-white ml-auto"
                      >
                        Lepas Eraser & Selesai ✓
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-slate-500">Item ini tidak memiliki gambar untuk dihapus.</p>
              )}
            </div>
          )}

          {/* TAB 4: URUTAN TUMPUK (Z-INDEX / LAYERING) */}
          {editorTab === 'layer' && (
            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-slate-700">
                  Atur Urutan Tumpukan (Z-Index): Lapisan {selectedIndex + 1} / {placedItems.length}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    disabled={selectedIndex === 0}
                    onClick={() => moveLayer('back')}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 font-semibold text-slate-700 inline-flex items-center gap-1"
                  >
                    <ChevronsDown className="w-3.5 h-3.5" /> Paling Belakang
                  </button>
                  <button
                    type="button"
                    disabled={selectedIndex === 0}
                    onClick={() => moveLayer('down')}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 font-semibold text-slate-700 inline-flex items-center gap-1"
                  >
                    <ArrowDown className="w-3.5 h-3.5" /> Mundur
                  </button>
                  <button
                    type="button"
                    disabled={selectedIndex === placedItems.length - 1}
                    onClick={() => moveLayer('up')}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-40 font-semibold text-slate-700 inline-flex items-center gap-1"
                  >
                    <ArrowUp className="w-3.5 h-3.5" /> Maju
                  </button>
                  <button
                    type="button"
                    disabled={selectedIndex === placedItems.length - 1}
                    onClick={() => moveLayer('front')}
                    className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-40 font-semibold text-white inline-flex items-center gap-1"
                  >
                    <ChevronsUp className="w-3.5 h-3.5" /> Paling Depan
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                {placedItems.map((layerItem, lIdx) => (
                  <button
                    key={layerItem.id}
                    type="button"
                    onClick={() => setActiveItemId(layerItem.id)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-semibold inline-flex items-center gap-1 border transition-colors ${
                      layerItem.id === activeItemId
                        ? 'bg-rose-50 border-rose-400 text-rose-700'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <span className="font-mono text-slate-400">#{lIdx + 1}</span>
                    <span className="max-w-[90px] truncate">{layerItem.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {!readOnly && !selectedItem && placedItems.length > 0 && (
        <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
          <span>
            💡 Klik salah satu bunga di kanvas untuk memperbesar/memperkecil, memutar, crop, atau menggunakan eraser.
          </span>
          <span className="font-semibold text-slate-700">Total: {placedItems.length} terpasang</span>
        </div>
      )}
    </div>
  );
}
