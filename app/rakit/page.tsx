'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCart, CartComponent } from '@/lib/cart';
import { formatRupiah, validateUnitCapacity } from '@/lib/pricing';
import {
  Sparkles,
  Check,
  ChevronRight,
  ChevronLeft,
  AlertCircle,
  ShoppingBag,
  Info,
  Heart,
  Plus,
  Move,
  Layers,
} from 'lucide-react';
import VisualBouquetCanvas, { PlacedCanvasItem } from '@/components/VisualBouquetCanvas';
import { BOUQUET_WRAPPINGS, BouquetWrappingOption } from '@/lib/wrappings';

export default function GiftBuilderPage() {
  const router = useRouter();
  const { addToCart } = useCart();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);

  // Data from catalog API
  const [boxTypes, setBoxTypes] = useState<any[]>([]);
  const [componentCategories, setComponentCategories] = useState<any[]>([]);
  const [cardMaxChars, setCardMaxChars] = useState(200);

  // User selections
  const [selectedBoxType, setSelectedBoxType] = useState<any | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<any | null>(null);
  const [selectedWrapping, setSelectedWrapping] = useState<BouquetWrappingOption>(BOUQUET_WRAPPINGS[0]);
  const [placedCanvasItems, setPlacedCanvasItems] = useState<PlacedCanvasItem[]>([]);
  const [cardMessage, setCardMessage] = useState('');

  // Fetch catalog data
  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch('/api/catalog');
        const data = await res.json();
        setBoxTypes(data.boxTypes || []);
        setComponentCategories(data.componentCategories || []);

        if (data.boxTypes && data.boxTypes.length > 0) {
          const firstBox = data.boxTypes[0];
          setSelectedBoxType(firstBox);
          if (firstBox.variants && firstBox.variants.length > 0) {
            setSelectedVariant(firstBox.variants[0]);
          }
        }
      } catch (err) {
        console.error('Failed to load builder data', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const allComponents = componentCategories.flatMap((cat) => cat.components || []);
  const isiComponents = allComponents.filter((c) => c.kind === 'ISI');
  const tambahanComponents = allComponents.filter((c) => c.kind === 'TAMBAHAN');

  // Group placed canvas items into CartComponent summary
  const componentSummaryMap: Record<string, { comp: any; qty: number }> = {};
  for (const item of placedCanvasItems) {
    if (!componentSummaryMap[item.componentId]) {
      const orig = allComponents.find((c) => c.id === item.componentId);
      componentSummaryMap[item.componentId] = {
        comp: orig || item,
        qty: 0,
      };
    }
    componentSummaryMap[item.componentId].qty += 1;
  }

  const selectedIsiList: CartComponent[] = Object.values(componentSummaryMap).map(({ comp, qty }) => ({
    componentId: comp.id,
    name: comp.name,
    kind: comp.kind,
    unitPrice: comp.price,
    qty,
    unitSize: comp.unit_size,
  }));

  // Capacity validation
  const minUnits = selectedVariant?.min_units || 0;
  const capacityUnits = selectedVariant?.capacity_units || 0;
  const capacityCheck = validateUnitCapacity(selectedIsiList, minUnits, capacityUnits);

  // Calculate live price
  const basePrice = selectedVariant?.base_price || 0;
  const componentsPrice = selectedIsiList.reduce((sum, c) => sum + c.unitPrice * c.qty, 0);
  const liveTotal = basePrice + componentsPrice;

  // Add Item to Canvas (Tap / Click helper)
  const handleAddCanvasItem = (comp: any) => {
    if (comp.stock !== null && comp.stock !== undefined) {
      const currentQty = placedCanvasItems.filter((i) => i.componentId === comp.id).length;
      if (currentQty >= comp.stock) {
        alert(`Stok ${comp.name} sudah mencapai batas (${comp.stock} pcs).`);
        return;
      }
    }

    // Natural flower positioning calculation
    const count = placedCanvasItems.length;
    const angle = (count * 137.5 * Math.PI) / 180; // golden angle distribution
    const radius = Math.min(30, 10 + count * 3);
    const x = Math.max(18, Math.min(82, 50 + Math.cos(angle) * radius));
    const y = Math.max(15, Math.min(65, 42 + Math.sin(angle) * (radius * 0.7)));

    const newItem: PlacedCanvasItem = {
      id: `placed-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      componentId: comp.id,
      name: comp.name,
      kind: comp.kind,
      price: comp.price,
      unitSize: comp.unit_size,
      image: comp.image,
      x: Math.round(x),
      y: Math.round(y),
      rotation: Math.round((Math.random() - 0.5) * 30),
      scale: 1,
      crop: { top: 0, right: 0, bottom: 0, left: 0 },
      cornerRadius: 0,
    };

    setPlacedCanvasItems((prev) => [...prev, newItem]);
  };

  const handleDuplicateCanvasItem = (item: PlacedCanvasItem) => {
    const comp = allComponents.find((c) => c.id === item.componentId);
    if (comp && comp.stock !== null && comp.stock !== undefined) {
      const currentQty = placedCanvasItems.filter((i) => i.componentId === comp.id).length;
      if (currentQty >= comp.stock) {
        alert(`Stok ${comp.name} sudah mencapai batas (${comp.stock} pcs).`);
        return;
      }
    }

    const cloned: PlacedCanvasItem = {
      ...item,
      id: `placed-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      x: Math.min(88, item.x + 5),
      y: Math.min(82, item.y + 3),
      crop: item.crop ? { ...item.crop } : { top: 0, right: 0, bottom: 0, left: 0 },
    };
    setPlacedCanvasItems((prev) => [...prev, cloned]);
  };

  const handleFinish = () => {
    if (!selectedVariant || !capacityCheck.isValid) return;

    const isBouquet = selectedBoxType?.slug === 'buket';
    addToCart({
      type: 'CUSTOM',
      variantId: selectedVariant.id,
      variantName: `${selectedBoxType.name} - ${selectedVariant.name}`,
      boxTypeName: selectedBoxType.name,
      wrappingId: isBouquet ? selectedWrapping.id : undefined,
      wrappingName: isBouquet ? selectedWrapping.name : undefined,
      unitPrice: basePrice,
      qty: 1,
      lineTotal: liveTotal,
      image: isBouquet ? selectedWrapping.image : selectedBoxType.image,
      components: selectedIsiList,
      cardMessage: cardMessage.trim() || undefined,
    });

    router.push('/keranjang');
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-3">
        <Sparkles className="w-8 h-8 text-rose-500 animate-spin mx-auto" />
        <p className="text-sm text-slate-500">Menyiapkan studio perakit kado...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-32 space-y-8">
      {/* Step Indicator Header */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-rose-600 uppercase tracking-widest">
              Langkah {step} dari 5
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {step === 1 && '1. Pilih Jenis & Ukuran Kado'}
              {step === 2 && '2. Rakit & Tempel Bahan ke Kanvas Buket'}
              {step === 3 && '3. Tambah Aksesoris Dekorasi'}
              {step === 4 && '4. Tulis Pesan Kartu Ucapan'}
              {step === 5 && '5. Ringkasan Desain & Tambah ke Keranjang'}
            </h1>
          </div>

          <div className="hidden sm:flex items-center gap-1 text-xs font-semibold text-slate-400">
            <span className={step >= 1 ? 'text-rose-600 font-bold' : ''}>Ukuran</span> &rarr;
            <span className={step >= 2 ? 'text-rose-600 font-bold' : ''}>Desain Kanvas</span> &rarr;
            <span className={step >= 3 ? 'text-rose-600 font-bold' : ''}>Tambahan</span> &rarr;
            <span className={step >= 4 ? 'text-rose-600 font-bold' : ''}>Kartu</span> &rarr;
            <span className={step >= 5 ? 'text-rose-600 font-bold' : ''}>Selesai</span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
          <div
            className="bg-gradient-to-r from-rose-500 to-pink-500 h-full transition-all duration-300"
            style={{ width: `${(step / 5) * 100}%` }}
          />
        </div>
      </div>

      {/* STEP 1: JENIS & UKURAN */}
      {step === 1 && (
        <div className="space-y-8">
          <div>
            <label className="text-sm font-bold text-slate-800 block mb-3">
              Pilih Jenis Kado:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {boxTypes.map((bt) => {
                const isSelected = selectedBoxType?.id === bt.id;
                return (
                  <button
                    key={bt.id}
                    type="button"
                    onClick={() => {
                      setSelectedBoxType(bt);
                      if (bt.variants && bt.variants.length > 0) {
                        setSelectedVariant(bt.variants[0]);
                      }
                    }}
                    className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                      isSelected
                        ? 'border-rose-500 bg-rose-50/40 shadow-sm ring-2 ring-rose-500/20'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div>
                      {bt.image && (
                        <div className="aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 mb-3">
                          <img src={bt.image} alt={bt.name} className="w-full h-full object-cover" />
                        </div>
                      )}
                      <h2 className="font-bold text-slate-900">{bt.name}</h2>
                      <p className="text-xs text-slate-500 mt-1">{bt.description}</p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-400">Pilihan varian:</span>
                      <span className="text-rose-600">{bt.variants?.length || 0} ukuran</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {selectedBoxType && (
            <div>
              <label className="text-sm font-bold text-slate-800 block mb-3">
                Pilih Ukuran ({selectedBoxType.name}):
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {selectedBoxType.variants?.map((v: any) => {
                  const isSelected = selectedVariant?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariant(v)}
                      className={`p-4 rounded-2xl border text-left transition-all ${
                        isSelected
                          ? 'border-rose-500 bg-rose-50/40 shadow-sm ring-2 ring-rose-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <h2 className="font-bold text-slate-900">{v.name}</h2>
                        {isSelected && <Check className="w-4 h-4 text-rose-600" />}
                      </div>

                      <div className="mt-2">
                        <span className="text-xs text-slate-400 block">Harga Dasar</span>
                        <span className="text-lg font-extrabold text-rose-600">
                          {formatRupiah(v.base_price)}
                        </span>
                      </div>

                      <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                        <div>• Kapasitas isi: {v.min_units} – {v.capacity_units} unit</div>
                        <div>• Termasuk wrapping, pita, & perakitan</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {selectedBoxType && selectedBoxType.slug === 'buket' && (
            <div>
              <label className="text-sm font-bold text-slate-800 block mb-1">
                Pilih Kertas Wrapping Buket HD (5 Pilihan Real-Live):
              </label>
              <p className="text-xs text-slate-500 mb-3">
                Sudah termasuk dalam harga dasar varian buket dan bisa diganti langsung di kanvas desain.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {BOUQUET_WRAPPINGS.map((wrap) => {
                  const isSelected = selectedWrapping.id === wrap.id;
                  return (
                    <button
                      key={wrap.id}
                      type="button"
                      onClick={() => setSelectedWrapping(wrap)}
                      className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'border-rose-500 bg-rose-50/50 shadow-sm ring-2 ring-rose-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="aspect-[3/4] rounded-xl bg-gradient-to-b from-slate-50 to-rose-50/30 overflow-hidden mb-2.5 flex items-center justify-center p-1.5">
                        <img
                          src={wrap.image}
                          alt={wrap.name}
                          className="w-full h-full object-contain drop-shadow-sm"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <h3 className="font-bold text-xs text-slate-900 leading-tight">{wrap.name}</h3>
                          {isSelected && <Check className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                        </div>
                        <p className="text-[10px] text-slate-500 mt-1 line-clamp-2">{wrap.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* STEP 2: KANVAS VISUAL DRAG-AND-DROP & ISIAN UTAMA */}
      {step === 2 && (
        <div className="space-y-6">
          {/* Capacity Meter Bar */}
          <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200 shadow-xs space-y-3 sticky top-16 z-20">
            <div className="flex items-center justify-between text-xs sm:text-sm font-bold">
              <span className="text-slate-800 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-rose-500" />
                Meteran Kapasitas ({selectedVariant?.name}):
              </span>
              <span className={capacityCheck.isValid ? 'text-emerald-600 font-extrabold' : 'text-rose-600 font-extrabold'}>
                {capacityCheck.usedUnits} / {capacityUnits} unit (Minimal {minUnits} unit)
              </span>
            </div>

            {/* Visual meter bar */}
            <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden p-0.5 border border-slate-200">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  capacityCheck.usedUnits > capacityUnits
                    ? 'bg-rose-500'
                    : capacityCheck.usedUnits >= minUnits
                    ? 'bg-emerald-500'
                    : 'bg-amber-400'
                }`}
                style={{
                  width: `${Math.min(100, (capacityCheck.usedUnits / (capacityUnits || 1)) * 100)}%`,
                }}
              />
            </div>

            {!capacityCheck.isValid && (
              <p className="text-xs text-rose-600 flex items-center gap-1 font-medium">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {capacityCheck.error}
              </p>
            )}
            {capacityCheck.isValid && (
              <p className="text-xs text-emerald-600 flex items-center gap-1 font-medium">
                <Check className="w-3.5 h-3.5 shrink-0" />
                Kapasitas buket terpenuhi! Anda bisa lanjut atau geser posisi bunga di buket.
              </p>
            )}
          </div>

          {/* VISUAL DRAG-AND-DROP CANVAS */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-4">
            <VisualBouquetCanvas
              boxType={selectedBoxType}
              variant={selectedVariant}
              placedItems={placedCanvasItems}
              onItemsChange={setPlacedCanvasItems}
              onAddItem={handleAddCanvasItem}
              selectedWrapping={selectedWrapping}
              onSelectWrapping={setSelectedWrapping}
              onDuplicateItem={handleDuplicateCanvasItem}
            />
          </div>

          {/* COMPONENT SELECTION PALETTE / TRAY */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                Pilih Bahan untuk Ditaruh di Buket:
              </h3>
              <span className="text-xs text-slate-400">
                (Tarik / Drag gambar ke kanvas atau klik tombol +)
              </span>
            </div>

            {componentCategories.map((cat) => {
              const catIsi = (cat.components || []).filter((c: any) => c.kind === 'ISI');
              if (catIsi.length === 0) return null;

              return (
                <div key={cat.id} className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-700 border-b border-slate-200 pb-1.5">
                    {cat.name}
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {catIsi.map((comp: any) => {
                      const qty = placedCanvasItems.filter((i) => i.componentId === comp.id).length;
                      const isOutOfStock = comp.stock !== null && comp.stock <= 0;

                      return (
                        <div
                          key={comp.id}
                          draggable={!isOutOfStock}
                          onDragStart={(e) => {
                            e.dataTransfer.setData('application/json', JSON.stringify(comp));
                          }}
                          className={`p-3 rounded-2xl border flex items-center justify-between gap-3 cursor-grab active:cursor-grabbing transition-all ${
                            isOutOfStock
                              ? 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed'
                              : qty > 0
                              ? 'bg-rose-50/60 border-rose-300 shadow-xs ring-1 ring-rose-200'
                              : 'bg-white border-slate-200 hover:border-slate-300 shadow-xs'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-b from-slate-50 to-rose-50/40 border border-slate-100 overflow-hidden shrink-0 flex items-center justify-center text-xl p-1">
                              {comp.image ? (
                                <img
                                  src={comp.image}
                                  alt={comp.name}
                                  className="w-full h-full object-contain"
                                />
                              ) : (
                                '🌸'
                              )}
                            </div>
                            <div>
                              <h5 className="font-bold text-xs text-slate-900 leading-tight">
                                {comp.name}
                              </h5>
                              <div className="text-[11px] text-slate-500 mt-0.5">
                                <span className="font-bold text-rose-600">{formatRupiah(comp.price)}</span>
                                {' • '}
                                <span>{comp.unit_size} unit</span>
                                {comp.stock !== null && comp.stock !== undefined && (
                                  <span className="text-slate-400"> • Stok {comp.stock}</span>
                                )}
                              </div>
                              {qty > 0 && (
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md mt-1 inline-block">
                                  {qty} terpasang di buket
                                </span>
                              )}
                            </div>
                          </div>

                          {!isOutOfStock ? (
                            <button
                              type="button"
                              onClick={() => handleAddCanvasItem(comp)}
                              className="px-3 py-1.5 rounded-xl font-bold text-xs bg-slate-900 hover:bg-rose-600 text-white transition-colors flex items-center gap-1 shrink-0"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              Pasang
                            </button>
                          ) : (
                            <span className="text-[11px] font-semibold text-slate-400">Habis</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          {selectedBoxType && selectedBoxType.slug === 'buket' && (
            <div>
              <label className="text-sm font-bold text-slate-800 block mb-1">
                Pilih Kertas Wrapping Buket HD (5 Pilihan Real-Live):
              </label>
              <p className="text-xs text-slate-500 mb-3">
                Sudah termasuk dalam harga dasar varian buket dan bisa diganti langsung di kanvas desain.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {BOUQUET_WRAPPINGS.map((wrap) => {
                  const isSelected = selectedWrapping.id === wrap.id;
                  return (
                    <button
                      key={wrap.id}
                      type="button"
                      onClick={() => setSelectedWrapping(wrap)}
                      className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'border-rose-500 bg-rose-50/50 shadow-sm ring-2 ring-rose-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="aspect-[3/4] rounded-xl bg-gradient-to-b from-slate-50 to-rose-50/30 overflow-hidden mb-2.5 flex items-center justify-center p-1.5">
                        <img
                          src={wrap.image}
                          alt={wrap.name}
                          className="w-full h-full object-contain drop-shadow-sm"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <h3 className="font-bold text-xs text-slate-900 leading-tight">{wrap.name}</h3>
                          {isSelected && <Check className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                        </div>
                        <p className="text-[10px] text-slate-500 mt-1 line-clamp-2">{wrap.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* STEP 3: TAMBAHAN DEKORASI */}
      {step === 3 && (
        <div className="space-y-6">
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-100 text-xs text-rose-700 flex items-center gap-2">
            <Info className="w-4 h-4 shrink-0" />
            Aksesoris dekorasi bersifat opsional dan otomatis dipasangkan pada buket tanpa mengurangi kapasitas unit bunga.
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {tambahanComponents.map((addon) => {
              const qty = placedCanvasItems.filter((i) => i.componentId === addon.id).length;
              return (
                <div
                  key={addon.id}
                  className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${
                    qty > 0
                      ? 'bg-rose-50/50 border-rose-300'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-xl bg-slate-100 overflow-hidden shrink-0 flex items-center justify-center text-2xl">
                      {addon.image ? (
                        <img src={addon.image} alt={addon.name} className="w-full h-full object-cover" />
                      ) : (
                        '🎀'
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">{addon.name}</h4>
                      <p className="text-xs text-rose-600 font-bold mt-0.5">
                        +{formatRupiah(addon.price)}
                      </p>
                      {qty > 0 && (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md mt-1 inline-block">
                          {qty} terpasang
                        </span>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddCanvasItem(addon)}
                    className="px-3.5 py-2 rounded-xl font-bold text-xs bg-slate-900 hover:bg-rose-600 text-white transition-colors inline-flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah
                  </button>
                </div>
              );
            })}
          </div>
          {selectedBoxType && selectedBoxType.slug === 'buket' && (
            <div>
              <label className="text-sm font-bold text-slate-800 block mb-1">
                Pilih Kertas Wrapping Buket HD (5 Pilihan Real-Live):
              </label>
              <p className="text-xs text-slate-500 mb-3">
                Sudah termasuk dalam harga dasar varian buket dan bisa diganti langsung di kanvas desain.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {BOUQUET_WRAPPINGS.map((wrap) => {
                  const isSelected = selectedWrapping.id === wrap.id;
                  return (
                    <button
                      key={wrap.id}
                      type="button"
                      onClick={() => setSelectedWrapping(wrap)}
                      className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'border-rose-500 bg-rose-50/50 shadow-sm ring-2 ring-rose-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="aspect-[3/4] rounded-xl bg-gradient-to-b from-slate-50 to-rose-50/30 overflow-hidden mb-2.5 flex items-center justify-center p-1.5">
                        <img
                          src={wrap.image}
                          alt={wrap.name}
                          className="w-full h-full object-contain drop-shadow-sm"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <h3 className="font-bold text-xs text-slate-900 leading-tight">{wrap.name}</h3>
                          {isSelected && <Check className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                        </div>
                        <p className="text-[10px] text-slate-500 mt-1 line-clamp-2">{wrap.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* STEP 4: KARTU UCAPAN */}
      {step === 4 && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <label className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Heart className="w-4 h-4 text-rose-500" />
                Pesan Kartu Ucapan (Gratis, Opsional)
              </label>
              <span
                className={`text-xs font-semibold ${
                  cardMessage.length > cardMaxChars ? 'text-rose-600 font-bold' : 'text-slate-400'
                }`}
              >
                {cardMessage.length} / {cardMaxChars} karakter
              </span>
            </div>

            <textarea
              rows={4}
              value={cardMessage}
              onChange={(e) => setCardMessage(e.target.value)}
              maxLength={cardMaxChars}
              placeholder="Tuliskan ucapan manismu di sini... (contoh: Selamat wisuda Sarah tercinta, semoga sukses selalu!)"
              className="w-full p-4 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 text-sm"
            />

            {cardMessage.trim() && (
              <div className="p-5 rounded-2xl bg-amber-50/50 border border-amber-200/80 space-y-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 block">
                  Pratinjau Kartu Cetak
                </span>
                <p className="text-sm font-serif italic text-slate-800 leading-relaxed whitespace-pre-wrap">
                  &ldquo;{cardMessage.trim()}&rdquo;
                </p>
              </div>
            )}
          </div>
          {selectedBoxType && selectedBoxType.slug === 'buket' && (
            <div>
              <label className="text-sm font-bold text-slate-800 block mb-1">
                Pilih Kertas Wrapping Buket HD (5 Pilihan Real-Live):
              </label>
              <p className="text-xs text-slate-500 mb-3">
                Sudah termasuk dalam harga dasar varian buket dan bisa diganti langsung di kanvas desain.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {BOUQUET_WRAPPINGS.map((wrap) => {
                  const isSelected = selectedWrapping.id === wrap.id;
                  return (
                    <button
                      key={wrap.id}
                      type="button"
                      onClick={() => setSelectedWrapping(wrap)}
                      className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'border-rose-500 bg-rose-50/50 shadow-sm ring-2 ring-rose-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="aspect-[3/4] rounded-xl bg-gradient-to-b from-slate-50 to-rose-50/30 overflow-hidden mb-2.5 flex items-center justify-center p-1.5">
                        <img
                          src={wrap.image}
                          alt={wrap.name}
                          className="w-full h-full object-contain drop-shadow-sm"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <h3 className="font-bold text-xs text-slate-900 leading-tight">{wrap.name}</h3>
                          {isSelected && <Check className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                        </div>
                        <p className="text-[10px] text-slate-500 mt-1 line-clamp-2">{wrap.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* STEP 5: RINGKASAN DESAIN & KERANJANG */}
      {step === 5 && (
        <div className="space-y-6">
          {/* Visual Canvas Snapshot Preview */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm space-y-3">
            <h3 className="font-bold text-sm text-slate-800 flex items-center gap-2 border-b border-slate-100 pb-2">
              <Sparkles className="w-4 h-4 text-rose-500" />
              Tampilan Desain Rangkaian Anda
            </h3>
            <VisualBouquetCanvas
              boxType={selectedBoxType}
              variant={selectedVariant}
              placedItems={placedCanvasItems}
              onItemsChange={setPlacedCanvasItems}
              onAddItem={handleAddCanvasItem}
              selectedWrapping={selectedWrapping}
              readOnly
            />
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
            <div className="border-b border-slate-100 pb-4">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Jenis & Ukuran
              </span>
              <h3 className="text-lg font-bold text-slate-900 mt-1">
                {selectedBoxType?.name} — {selectedVariant?.name}
              </h3>
              {selectedBoxType?.slug === 'buket' && (
                <p className="text-xs text-slate-600 mt-1">
                  Wrapping Pilihan: <span className="font-bold text-slate-800">{selectedWrapping.name}</span>
                </p>
              )}
              <p className="text-sm text-rose-600 font-bold mt-0.5">
                Harga Dasar: {formatRupiah(basePrice)}
              </p>
            </div>

            {/* List of items */}
            <div className="space-y-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Komposisi Pilihan
              </span>
              <ul className="divide-y divide-slate-100 text-sm">
                {selectedIsiList.map((item) => (
                  <li key={item.componentId} className="py-2.5 flex items-center justify-between">
                    <div>
                      <span className="font-medium text-slate-800">{item.name}</span>
                      <span className="text-xs text-slate-400 ml-2">
                        x{item.qty} ({item.unitSize * item.qty} unit)
                      </span>
                    </div>
                    <span className="font-semibold text-slate-700">
                      {formatRupiah(item.unitPrice * item.qty)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Card message review */}
            {cardMessage.trim() && (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 text-xs space-y-1">
                <span className="font-bold text-slate-700 block">Pesan Kartu Ucapan:</span>
                <p className="italic text-slate-600">&ldquo;{cardMessage.trim()}&rdquo;</p>
              </div>
            )}

            {/* Disclaimer PRD FR-05 & D-07 */}
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
              <Info className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
              <span>
                Catatan: Hasil akhir rangkaian asli dibuat langsung oleh perangkai profesional menggunakan bunga alami segar dan bahan berkualitas terbaik mengikuti panduan komposisi desain Anda.
              </span>
            </div>
          </div>
          {selectedBoxType && selectedBoxType.slug === 'buket' && (
            <div>
              <label className="text-sm font-bold text-slate-800 block mb-1">
                Pilih Kertas Wrapping Buket HD (5 Pilihan Real-Live):
              </label>
              <p className="text-xs text-slate-500 mb-3">
                Sudah termasuk dalam harga dasar varian buket dan bisa diganti langsung di kanvas desain.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {BOUQUET_WRAPPINGS.map((wrap) => {
                  const isSelected = selectedWrapping.id === wrap.id;
                  return (
                    <button
                      key={wrap.id}
                      type="button"
                      onClick={() => setSelectedWrapping(wrap)}
                      className={`p-3 rounded-2xl border text-left transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'border-rose-500 bg-rose-50/50 shadow-sm ring-2 ring-rose-500/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="aspect-[3/4] rounded-xl bg-gradient-to-b from-slate-50 to-rose-50/30 overflow-hidden mb-2.5 flex items-center justify-center p-1.5">
                        <img
                          src={wrap.image}
                          alt={wrap.name}
                          className="w-full h-full object-contain drop-shadow-sm"
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <h3 className="font-bold text-xs text-slate-900 leading-tight">{wrap.name}</h3>
                          {isSelected && <Check className="w-3.5 h-3.5 text-rose-600 shrink-0" />}
                        </div>
                        <p className="text-[10px] text-slate-500 mt-1 line-clamp-2">{wrap.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* STICKY BOTTOM PRICE & NAVIGATION BAR */}
      <div className="fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-rose-100 p-4 shadow-lg">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
          <div>
            <span className="text-xs text-slate-400 block font-medium">Perkiraan Harga:</span>
            <span className="text-xl sm:text-2xl font-black text-rose-600">
              {formatRupiah(liveTotal)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors inline-flex items-center gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                Kembali
              </button>
            )}

            {step < 5 ? (
              <button
                type="button"
                disabled={step === 2 && !capacityCheck.isValid}
                onClick={() => setStep(step + 1)}
                className="px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md inline-flex items-center gap-1.5"
              >
                Lanjut
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-gradient-to-r from-rose-600 to-pink-500 hover:from-rose-700 hover:to-pink-600 text-white shadow-md transition-all inline-flex items-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                Tambah ke Keranjang
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
