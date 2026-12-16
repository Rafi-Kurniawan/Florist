'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Search, ArrowUpDown, Tag, Wallet, Loader2 } from 'lucide-react';

export type CatalogSortOption = 'termurah' | 'termahal' | 'terbaru';

export interface CategoryOption {
  id: string;
  slug: string;
  label: string;
}

export interface PriceRangeOption {
  id: string;
  label: string;
}

interface CatalogSearchSortProps {
  occasions: CategoryOption[];
  budgetRanges: PriceRangeOption[];
  selectedOccasion: string;
  selectedBudget: string;
  searchQuery: string;
  selectedSort: CatalogSortOption;
}

export default function CatalogSearchSort({
  occasions,
  budgetRanges,
  selectedOccasion,
  selectedBudget,
  searchQuery,
  selectedSort,
}: CatalogSearchSortProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState(searchQuery);
  const [occasion, setOccasion] = useState(selectedOccasion);
  const [budget, setBudget] = useState(selectedBudget);
  const [sort, setSort] = useState<CatalogSortOption>(selectedSort);

  // Sinkronkan state ketika URL berubah (mis. klik Reset Filter atau hapus chip filter)
  useEffect(() => {
    setQuery(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    setOccasion(selectedOccasion);
  }, [selectedOccasion]);

  useEffect(() => {
    setBudget(selectedBudget);
  }, [selectedBudget]);

  useEffect(() => {
    setSort(selectedSort);
  }, [selectedSort]);

  const navigateWith = (next: {
    q?: string;
    acara?: string;
    bujet?: string;
    urut?: CatalogSortOption;
  }) => {
    const qVal = (next.q !== undefined ? next.q : query).trim();
    const acaraVal = next.acara !== undefined ? next.acara : occasion;
    const bujetVal = next.bujet !== undefined ? next.bujet : budget;
    const urutVal = next.urut !== undefined ? next.urut : sort;

    const params = new URLSearchParams();
    if (acaraVal) params.set('acara', acaraVal);
    if (bujetVal) params.set('bujet', bujetVal);
    if (qVal) params.set('q', qVal);
    if (urutVal && urutVal !== 'termurah') params.set('urut', urutVal);

    const qs = params.toString();
    const target = qs ? `/katalog?${qs}` : '/katalog';

    startTransition(() => {
      router.push(target, { scroll: false });
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateWith({ q: query });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Baris 1: Pencarian */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            name="q"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari nama produk, bunga, cokelat, atau hampers..."
            className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-slate-200 hover:border-rose-300 focus:outline-none focus:ring-2 focus:ring-rose-500 bg-slate-50/60 focus:bg-white transition-all"
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="sm:w-36 py-2.5 px-5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-rose-600 to-pink-500 hover:from-rose-700 hover:to-pink-600 active:scale-95 transition-all shadow-sm hover:shadow-md inline-flex items-center justify-center gap-1.5 disabled:opacity-70 shrink-0"
        >
          {isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Memuat...</span>
            </>
          ) : (
            'Cari'
          )}
        </button>
      </div>

      {/* Baris 2: 3 Dropdown Rapi (Kategori Hadiah, Kisaran Harga, Urutkan) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label
            htmlFor="filter-kategori"
            className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5"
          >
            Kategori Hadiah
          </label>
          <div className="relative">
            <Tag className="w-4 h-4 text-rose-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              id="filter-kategori"
              name="acara"
              value={occasion}
              disabled={isPending}
              onChange={(e) => {
                const val = e.target.value;
                setOccasion(val);
                navigateWith({ acara: val });
              }}
              className="w-full pl-10 pr-8 py-2.5 text-sm rounded-xl border border-slate-200 hover:border-rose-300 focus:outline-none focus:ring-2 focus:ring-rose-500 bg-slate-50/50 focus:bg-white text-slate-800 font-medium cursor-pointer transition-all disabled:opacity-60"
            >
              <option value="">Semua Kategori</option>
              {occasions.map((occ) => (
                <option key={occ.id} value={occ.slug}>
                  {occ.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="filter-harga"
            className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5"
          >
            Kisaran Harga
          </label>
          <div className="relative">
            <Wallet className="w-4 h-4 text-amber-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              id="filter-harga"
              name="bujet"
              value={budget}
              disabled={isPending}
              onChange={(e) => {
                const val = e.target.value;
                setBudget(val);
                navigateWith({ bujet: val });
              }}
              className="w-full pl-10 pr-8 py-2.5 text-sm rounded-xl border border-slate-200 hover:border-rose-300 focus:outline-none focus:ring-2 focus:ring-rose-500 bg-slate-50/50 focus:bg-white text-slate-800 font-medium cursor-pointer transition-all disabled:opacity-60"
            >
              <option value="">Semua Harga</option>
              {budgetRanges.map((br) => (
                <option key={br.id} value={br.label}>
                  {br.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="filter-urutkan"
            className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5"
          >
            Urutkan
          </label>
          <div className="relative">
            <ArrowUpDown className="w-4 h-4 text-rose-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              id="filter-urutkan"
              name="urut"
              value={sort}
              disabled={isPending}
              onChange={(e) => {
                const val = e.target.value as CatalogSortOption;
                setSort(val);
                navigateWith({ urut: val });
              }}
              className="w-full pl-10 pr-8 py-2.5 text-sm rounded-xl border border-rose-200/90 hover:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-500 bg-rose-50/40 focus:bg-white text-slate-800 font-semibold cursor-pointer transition-all disabled:opacity-60"
            >
              <option value="termurah">Harga Termurah</option>
              <option value="termahal">Harga Termahal</option>
              <option value="terbaru">Produk Terbaru</option>
            </select>
          </div>
        </div>
      </div>
    </form>
  );
}
