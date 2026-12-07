'use client';

import React, { useState, useRef, useEffect } from 'react';
import { formatRupiah } from '@/lib/pricing';
import { Trash2, RotateCw, Sparkles, Move, Plus, Info, Check } from 'lucide-react';

export interface PlacedCanvasItem {
  id: string; // unique instance id on canvas
  componentId: string;
  name: string;
  kind: 'ISI' | 'TAMBAHAN';
  price: number;
  unitSize: number;
  image?: string;
  x: number; // percentage 0-100%
  y: number; // percentage 0-100%
  rotation: number; // degrees
  scale: number;
}

interface VisualBouquetCanvasProps {
  boxType: any;
  variant: any;
  placedItems: PlacedCanvasItem[];
  onItemsChange: (items: PlacedCanvasItem[]) => void;
  onAddItem: (component: any) => void;
}

export default function VisualBouquetCanvas({
  boxType,
  variant,
  placedItems,
  onItemsChange,
  onAddItem,
}: VisualBouquetCanvasProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [draggingItemId, setDraggingItemId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Handle Drag from External Component Tray (HTML5 drag & drop)
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const dataStr = e.dataTransfer.getData('application/json');
    if (!dataStr || !canvasRef.current) return;

    try {
      const comp = JSON.parse(dataStr);
      const rect = canvasRef.current.getBoundingClientRect();
      const dropX = ((e.clientX - rect.left) / rect.width) * 100;
      const dropY = ((e.clientY - rect.top) / rect.height) * 100;

      // Constrain within bouquet zone (20% to 80% x, 15% to 75% y)
      const clampedX = Math.max(15, Math.min(85, dropX));
      const clampedY = Math.max(15, Math.min(75, dropY));

      const newItem: PlacedCanvasItem = {
        id: `placed-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        componentId: comp.id,
        name: comp.name,
        kind: comp.kind,
        price: comp.price,
        unitSize: comp.unit_size,
        image: comp.image,
        x: clampedX,
        y: clampedY,
        rotation: (Math.random() - 0.5) * 20, // small natural angle
        scale: 1,
      };

      onItemsChange([...placedItems, newItem]);
      setActiveItemId(newItem.id);
    } catch (err) {
      console.error('Drop parse error', err);
    }
  };

  // Internal Canvas Item Movement (Touch & Pointer)
  const handlePointerDownItem = (e: React.PointerEvent, item: PlacedCanvasItem) => {
    e.stopPropagation();
    setActiveItemId(item.id);
    setDraggingItemId(item.id);

    if (canvasRef.current) {
      const rect = canvasRef.current.getBoundingClientRect();
      const itemPxX = (item.x / 100) * rect.width;
      const itemPxY = (item.y / 100) * rect.height;
      setDragOffset({
        x: (e.clientX - rect.left) - itemPxX,
        y: (e.clientY - rect.top) - itemPxY,
      });
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingItemId || !canvasRef.current) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const clientX = e.clientX - rect.left - dragOffset.x;
    const clientY = e.clientY - rect.top - dragOffset.y;

    let newX = (clientX / rect.width) * 100;
    let newY = (clientY / rect.height) * 100;

    // Boundaries
    newX = Math.max(10, Math.min(90, newX));
    newY = Math.max(10, Math.min(80, newY));

    onItemsChange(
      placedItems.map((item) =>
        item.id === draggingItemId ? { ...item, x: newX, y: newY } : item
      )
    );
  };

  const handlePointerUp = () => {
    setDraggingItemId(null);
  };

  const handleRotateItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onItemsChange(
      placedItems.map((item) =>
        item.id === id ? { ...item, rotation: (item.rotation + 25) % 360 } : item
      )
    );
  };

  const handleRemoveItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onItemsChange(placedItems.filter((item) => item.id !== id));
    if (activeItemId === id) setActiveItemId(null);
  };

  const handleClearAll = () => {
    onItemsChange([]);
    setActiveItemId(null);
  };

  const handleAutoArrange = () => {
    if (placedItems.length === 0) return;
    // Naturally arrange items in an arched bouquet cluster
    const arranged = placedItems.map((item, idx) => {
      const total = placedItems.length;
      const progress = total === 1 ? 0.5 : idx / (total - 1);
      // Arc coordinates
      const angle = (progress - 0.5) * Math.PI * 0.8; // arc
      const radius = 25;
      const centerX = 50;
      const centerY = 45;

      const x = centerX + Math.sin(angle) * radius;
      const y = centerY - Math.cos(angle) * (radius * 0.6) + (idx % 2 === 0 ? 0 : 6);
      const rotation = (progress - 0.5) * 35;

      return {
        ...item,
        x: Math.round(x),
        y: Math.round(y),
        rotation: Math.round(rotation),
      };
    });

    onItemsChange(arranged);
  };

  // Determine wrapper design based on BoxType
  const isHamper = boxType?.slug?.includes('hampers');
  const isBox = boxType?.slug?.includes('kotak');

  return (
    <div className="space-y-3">
      {/* Canvas Header & Action Controls */}
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-slate-700 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-rose-500" />
          Kanvas Desain Buket ({placedItems.length} bahan terpasang)
        </span>

        <div className="flex items-center gap-2">
          {placedItems.length > 1 && (
            <button
              type="button"
              onClick={handleAutoArrange}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold transition-colors"
            >
              Rapikan Otomatis
            </button>
          )}

          {placedItems.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-[11px] font-semibold transition-colors"
            >
              Kosongkan Kanvas
            </button>
          )}
        </div>
      </div>

      {/* The Visual Canvas Stage */}
      <div
        ref={canvasRef}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onClick={() => setActiveItemId(null)}
        className="relative w-full aspect-[4/3] sm:aspect-[16/11] rounded-3xl overflow-hidden select-none border-2 border-dashed border-rose-200/90 shadow-inner bg-gradient-to-b from-rose-50/70 via-pink-50/30 to-amber-50/40 touch-none cursor-crosshair"
      >
        {/* Background Visual Watermark & Guidelines */}
        <div className="absolute inset-0 flex flex-col items-center justify-start pt-4 pointer-events-none opacity-40">
          <p className="text-[11px] font-semibold text-rose-400/80 bg-white/70 px-3 py-0.5 rounded-full shadow-xs">
            {placedItems.length === 0
              ? 'Seret (drag) atau klik bahan di bawah untuk menaruh di buket'
              : 'Klik & geser bahan untuk memindahkan posisi di buket'}
          </p>
        </div>

        {/* Realistic Bouquet Wrapper / Box Graphics at the Bottom Layer */}
        <div className="absolute inset-x-0 bottom-0 pointer-events-none flex flex-col items-center justify-end z-0">
          {isHamper ? (
            /* Hamper Basket */
            <div className="w-64 sm:w-80 h-32 bg-amber-800/80 rounded-t-3xl border-4 border-amber-900/60 shadow-xl flex items-center justify-center relative overflow-hidden">
              <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:12px_12px]" />
              <div className="w-16 h-8 rounded-full bg-amber-950/40 border border-amber-700/50 mb-4" />
              <span className="absolute bottom-3 text-xs font-bold text-amber-200 uppercase tracking-widest">
                {boxType.name}
              </span>
            </div>
          ) : isBox ? (
            /* Gift Box with Ribbon */
            <div className="w-56 sm:w-72 h-36 bg-gradient-to-tr from-pink-600 to-rose-500 rounded-t-2xl shadow-xl border-t-4 border-pink-400 relative flex items-center justify-center">
              {/* Box Ribbon */}
              <div className="w-8 h-full bg-amber-300 shadow-sm" />
              <div className="w-full h-8 bg-amber-300 absolute shadow-sm" />
              <div className="w-14 h-14 rounded-full bg-amber-400 absolute -top-7 border-2 border-amber-200 shadow-md flex items-center justify-center text-xs font-bold text-amber-950">
                🎀
              </div>
              <span className="absolute bottom-2 text-xs font-bold text-white uppercase tracking-wider drop-shadow-sm">
                {boxType.name}
              </span>
            </div>
          ) : (
            /* Classic Bouquet Wrapping Cone with Paper Layers */
            <div className="relative w-64 sm:w-80 h-44 flex items-end justify-center">
              {/* Outer Wrapping Paper Fold */}
              <div
                className="absolute bottom-0 w-64 sm:w-80 h-40 bg-gradient-to-t from-slate-900 via-slate-800 to-slate-700 shadow-2xl rounded-b-3xl border-t-2 border-slate-600"
                style={{
                  clipPath: 'polygon(15% 0%, 85% 0%, 65% 100%, 35% 100%)',
                }}
              />
              {/* Inner Tissue Lining (Gold/Rose accent) */}
              <div
                className="absolute bottom-8 w-52 sm:w-64 h-32 bg-gradient-to-t from-rose-200 to-pink-100 shadow-inner"
                style={{
                  clipPath: 'polygon(10% 0%, 90% 0%, 70% 100%, 30% 100%)',
                }}
              />
              {/* Satin Bow Ribbon in Center */}
              <div className="absolute bottom-10 z-10 flex flex-col items-center">
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-400 to-amber-200 shadow-md flex items-center justify-center text-sm font-bold border border-amber-300">
                  🎀
                </div>
                <div className="flex gap-2 -mt-1">
                  <div className="w-2.5 h-7 bg-amber-400 rotate-12 rounded-b-sm shadow-xs" />
                  <div className="w-2.5 h-7 bg-amber-400 -rotate-12 rounded-b-sm shadow-xs" />
                </div>
              </div>
              <span className="absolute bottom-2 z-10 text-[10px] font-bold text-slate-300 tracking-widest uppercase">
                {boxType.name} — {variant.name}
              </span>
            </div>
          )}
        </div>

        {/* Placed Items Layer on Top of the Bouquet */}
        {placedItems.map((item, index) => {
          const isSelected = activeItemId === item.id;
          return (
            <div
              key={item.id}
              onPointerDown={(e) => handlePointerDownItem(e, item)}
              className={`absolute cursor-grab active:cursor-grabbing transition-transform duration-75 z-10 group ${
                isSelected ? 'ring-2 ring-rose-500 rounded-full scale-105 z-20' : ''
              }`}
              style={{
                left: `${item.x}%`,
                top: `${item.y}%`,
                transform: `translate(-50%, -50%) rotate(${item.rotation}deg)`,
              }}
            >
              {/* Graphic element */}
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 flex items-center justify-center drop-shadow-md hover:drop-shadow-xl transition-all">
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.name}
                    draggable={false}
                    className="w-full h-full object-contain pointer-events-none rounded-full"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-white/90 shadow-md flex items-center justify-center text-3xl">
                    {item.name.toLowerCase().includes('mawar')
                      ? '🌹'
                      : item.name.toLowerCase().includes('cokelat')
                      ? '🍫'
                      : item.name.toLowerCase().includes('boneka')
                      ? '🧸'
                      : item.name.toLowerCase().includes('balon')
                      ? '🎈'
                      : item.name.toLowerCase().includes('pita')
                      ? '🎀'
                      : '🌸'}
                  </div>
                )}

                {/* Controls overlay when selected or hovered */}
                <div
                  className={`absolute -top-3 -right-3 flex items-center gap-1 ${
                    isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                  } transition-opacity z-30`}
                >
                  <button
                    type="button"
                    onClick={(e) => handleRotateItem(item.id, e)}
                    className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center shadow-md hover:bg-slate-700"
                    title="Putar sudut"
                  >
                    <RotateCw className="w-3 h-3" />
                  </button>

                  <button
                    type="button"
                    onClick={(e) => handleRemoveItem(item.id, e)}
                    className="w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-md hover:bg-rose-700"
                    title="Hapus bahan"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
        <span>💡 Tips: Klik gambar di atas buket untuk memutar sudut atau menghapusnya.</span>
        <span>Ukuran buket: {variant.name}</span>
      </div>
    </div>
  );
}
