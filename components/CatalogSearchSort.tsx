'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Search, ArrowUpDown, Loader2 } from 'lucide-react';

export type CatalogSortOption = 'termurah' | 'termahal' | 'terbaru';

interface CatalogSearchSortProps {
  selectedOccasion: string;
  selectedBudget: string;
  searchQuery: string;
  selectedSort: CatalogSortOption;
}

export default function CatalogSearchSort({
  selectedOccasion,
  selectedBudget,
  searchQuery,
  selectedSort,
}: CatalogSearchSortProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState(searchQuery);
  const [sort, setSort] = useState<CatalogSortOption>(selectedSort);

  // Sinkronkan input & dropdown setiap kali URL berubah (mis. klik Reset Filter)
  useEffect(() => {
    setQuery(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    setSort(selectedSort);
  }, [selectedSort]);

  const navigateWith = (nextQuery: string, nextSort: CatalogSortOption) => {
    const params = new URLSearchParams();
    if (selectedOccasion) params.set('acara', selectedOccasion);
    if (selectedBudget) params.set('bujet', selectedBudget);
    const trimmed = nextQuery.trim();
    if (trimmed) params.set('q', trimmed);
    if (nextSort && nextSort !== 'termurah') params.set('urut', nextSort);

    const qs = params.toString();
    const target = qs ? `/katalog?${qs}` : '/katalog';

    startTransition(() => {
      router.push(target, { scroll: false });
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateWith(query, sort);
  };

  const handleSortChange = (nextSort: CatalogSortOption) => {
    setSort(nextSort);
    navigateWith(query, nextSort);
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-3">
      <div className="sm:col-span-6 lg:col-span-7 relative">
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

      <div className="sm:col-span-4 lg:col-span-3 relative">
        <ArrowUpDown className="w-4 h-4 text-rose-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <select
          name="urut"
          value={sort}
          onChange={(e) => handleSortChange(e.target.value as CatalogSortOption)}
          aria-label="Urutkan produk"
          disabled={isPending}
          className="w-full pl-10 pr-8 py-2.5 text-sm rounded-xl border border-rose-200/90 hover:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-500 bg-rose-50/40 focus:bg-white text-slate-800 font-semibold cursor-pointer transition-all disabled:opacity-60"
        >
          <option value="termurah">Harga Termurah</option>
          <option value="termahal">Harga Termahal</option>
          <option value="terbaru">Produk Terbaru</option>
        </select>
      </div>

      <div className="sm:col-span-2">
        <button
          type="submit"
          disabled={isPending}
          className="w-full py-2.5 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-rose-600 to-pink-500 hover:from-rose-700 hover:to-pink-600 active:scale-95 transition-all shadow-sm hover:shadow-md inline-flex items-center justify-center gap-1.5 disabled:opacity-70"
        >
          {isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Memuat...</span>
            </>
          ) : (
            'Terapkan'
          )}
        </button>
      </div>
    </form>
  );
}
