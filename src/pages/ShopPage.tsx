import React, { useEffect, useMemo, useState } from 'react';
import { Filter, Search, SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard';
import { useStore } from '../context/StoreContext';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'rating' | 'newest';

export const ShopPage: React.FC<{ initialCategory?: string; initialQuery?: string }> = ({
  initialCategory,
  initialQuery,
}) => {
  const { products, categories, inventoryMap, catalogLoading } = useStore();

  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory || 'All');
  const [searchQuery, setSearchQuery] = useState<string>(initialQuery || '');
  const [maxPrice, setMaxPrice] = useState<number>(3500);
  const [selectedPlantType, setSelectedPlantType] = useState<string>('All');
  const [selectedLight, setSelectedLight] = useState<string>('All');
  const [selectedMaintenance, setSelectedMaintenance] = useState<string>('All');
  const [selectedMaterial, setSelectedMaterial] = useState<string>('All');
  const [inStockOnly, setInStockOnly] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [visibleCount, setVisibleCount] = useState<number>(12);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);

  useEffect(() => {
    setSelectedCategory(initialCategory || 'All');
  }, [initialCategory]);

  useEffect(() => {
    if (initialQuery !== undefined) {
      setSearchQuery(initialQuery);
    }
  }, [initialQuery]);

  const plantTypes = useMemo(
    () => ['All', ...Array.from(new Set(products.map((p) => p.plantType)))],
    [products]
  );
  const lightOptions = ['All', 'Bright Indirect', 'Direct Sun', 'Low Light', 'N/A'];
  const maintenanceOptions = ['All', 'Easy', 'Moderate', 'Zero Care'];
  const materialOptions = useMemo(
    () => ['All', ...Array.from(new Set(products.map((p) => p.potMaterial)))],
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (p.price > maxPrice) return false;
      if (selectedPlantType !== 'All' && p.plantType !== selectedPlantType) return false;
      if (selectedLight !== 'All' && p.lightRequirement !== selectedLight) return false;
      if (selectedMaintenance !== 'All' && p.maintenanceLevel !== selectedMaintenance) return false;
      if (selectedMaterial !== 'All' && p.potMaterial !== selectedMaterial) return false;
      const liveStock = inventoryMap[p.id]?.stockCount ?? p.stockCount;
      if (inStockOnly && (!p.inStock || liveStock <= 0)) return false;
      if (q) {
        const hay = `${p.name} ${p.category} ${p.plantType} ${p.potMaterial} ${p.shortDescription}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case 'price-asc':
        sorted.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        sorted.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        sorted.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
        break;
      case 'newest':
        sorted.sort((a, b) => (a.badge === 'New Arrival' ? -1 : 1) - (b.badge === 'New Arrival' ? -1 : 1));
        break;
      case 'featured':
      default:
        sorted.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
        break;
    }
    return sorted;
  }, [
    inStockOnly,
    inventoryMap,
    maxPrice,
    products,
    searchQuery,
    selectedCategory,
    selectedLight,
    selectedMaintenance,
    selectedMaterial,
    selectedPlantType,
    sortBy,
  ]);

  const resetFilters = () => {
    setSelectedCategory('All');
    setSearchQuery('');
    setMaxPrice(3500);
    setSelectedPlantType('All');
    setSelectedLight('All');
    setSelectedMaintenance('All');
    setSelectedMaterial('All');
    setInStockOnly(false);
    setSortBy('featured');
    setVisibleCount(12);
  };

  const activeFilterCount =
    (selectedCategory !== 'All' ? 1 : 0) +
    (selectedPlantType !== 'All' ? 1 : 0) +
    (selectedLight !== 'All' ? 1 : 0) +
    (selectedMaintenance !== 'All' ? 1 : 0) +
    (selectedMaterial !== 'All' ? 1 : 0) +
    (maxPrice < 3500 ? 1 : 0) +
    (inStockOnly ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0);

  const FilterPanel = () => (
    <div className="space-y-6 text-sm">
      <div className="flex items-center justify-between">
        <h2 className="font-sans text-xs font-semibold uppercase tracking-widest text-[#5C645C]">
          Refine Collection
        </h2>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-medium text-[#244B37] hover:underline"
          >
            Reset ({activeFilterCount})
          </button>
        )}
      </div>

      {/* Category */}
      <div className="space-y-2 border-t border-[#282C28]/10 pt-4">
        <p className="text-xs font-semibold text-[#282C28]">Category</p>
        <div className="space-y-1">
          {['All', ...categories.map((c) => c.name), 'Gift Sets'].map((catName) => (
            <button
              key={catName}
              type="button"
              onClick={() => {
                setSelectedCategory(catName);
                setVisibleCount(12);
              }}
              className={`block w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors ${
                selectedCategory === catName
                  ? 'bg-[#244B37] text-[#F7F5EF] font-medium'
                  : 'text-[#5C645C] hover:bg-[#EFECE4] hover:text-[#282C28]'
              }`}
            >
              {catName}
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div className="space-y-2.5 border-t border-[#282C28]/10 pt-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-[#282C28]">Max Price</p>
          <span className="text-xs font-medium text-[#244B37] tabular-nums">
            ₹{maxPrice.toLocaleString('en-IN')}
          </span>
        </div>
        <input
          type="range"
          min={500}
          max={3500}
          step={100}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          aria-label="Maximum price"
          className="w-full accent-[#244B37]"
        />
        <div className="flex justify-between text-[11px] text-[#5C645C] tabular-nums">
          <span>₹500</span>
          <span>₹3,500+</span>
        </div>
      </div>

      {/* Plant Type */}
      <div className="space-y-2 border-t border-[#282C28]/10 pt-4">
        <label htmlFor="filter-plant-type" className="block text-xs font-semibold text-[#282C28]">
          Plant / Product Type
        </label>
        <select
          id="filter-plant-type"
          value={selectedPlantType}
          onChange={(e) => setSelectedPlantType(e.target.value)}
          className="w-full px-3 py-2 rounded-lg bg-white border border-[#282C28]/15 text-xs text-[#282C28] focus:outline-none focus:border-[#244B37]"
        >
          {plantTypes.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* Light Requirements */}
      <div className="space-y-2 border-t border-[#282C28]/10 pt-4">
        <p className="text-xs font-semibold text-[#282C28]">Light Requirement</p>
        <div className="grid grid-cols-2 gap-1.5">
          {lightOptions.map((light) => (
            <button
              key={light}
              type="button"
              onClick={() => setSelectedLight(light)}
              className={`px-2.5 py-1.5 rounded-md text-xs text-left border transition-colors ${
                selectedLight === light
                  ? 'border-[#244B37] bg-[#244B37] text-[#F7F5EF] font-medium'
                  : 'border-[#282C28]/12 bg-white text-[#5C645C] hover:border-[#244B37]/40'
              }`}
            >
              {light}
            </button>
          ))}
        </div>
      </div>

      {/* Maintenance Level */}
      <div className="space-y-2 border-t border-[#282C28]/10 pt-4">
        <p className="text-xs font-semibold text-[#282C28]">Care Difficulty</p>
        <div className="grid grid-cols-2 gap-1.5">
          {maintenanceOptions.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setSelectedMaintenance(lvl)}
              className={`px-2.5 py-1.5 rounded-md text-xs text-left border transition-colors ${
                selectedMaintenance === lvl
                  ? 'border-[#244B37] bg-[#244B37] text-[#F7F5EF] font-medium'
                  : 'border-[#282C28]/12 bg-white text-[#5C645C] hover:border-[#244B37]/40'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Pot Material */}
      <div className="space-y-2 border-t border-[#282C28]/10 pt-4">
        <label htmlFor="filter-material" className="block text-xs font-semibold text-[#282C28]">
          Vessel Material
        </label>
        <select
          id="filter-material"
          value={selectedMaterial}
          onChange={(e) => setSelectedMaterial(e.target.value)}
          className="w-full px-3 py-2 rounded-lg bg-white border border-[#282C28]/15 text-xs text-[#282C28] focus:outline-none focus:border-[#244B37]"
        >
          {materialOptions.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      {/* Availability */}
      <div className="border-t border-[#282C28]/10 pt-4">
        <label className="flex items-center gap-2.5 cursor-pointer text-xs text-[#282C28]">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="rounded accent-[#244B37] w-4 h-4"
          />
          <span>In stock &amp; ready to ship</span>
        </label>
      </div>
    </div>
  );

  const displayedProducts = filteredProducts.slice(0, visibleCount);

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      {/* Header */}
      <div className="pb-8 border-b border-[#282C28]/10 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-[#5C645C] mb-2">
            Curated Botanical Store
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#282C28]">
            {selectedCategory === 'All' ? 'All Plants & Planters' : selectedCategory}
          </h1>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#5C645C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search catalog..."
              aria-label="Filter catalog by keyword"
              className="w-full sm:w-64 pl-9 pr-3 py-2.5 rounded-lg bg-white border border-[#282C28]/15 text-sm text-[#282C28] focus:outline-none focus:border-[#244B37]"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-[#282C28]/15 text-xs font-semibold text-[#282C28]"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
            </button>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort products"
              className="px-3.5 py-2.5 rounded-lg bg-white border border-[#282C28]/15 text-xs font-medium text-[#282C28] focus:outline-none focus:border-[#244B37]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
              <option value="newest">Newest Arrivals</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 bg-white p-6 rounded-xl border border-[#282C28]/8 sticky top-24">
          <FilterPanel />
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          <div className="flex items-center justify-between mb-6 text-xs text-[#5C645C]">
            <p className="tabular-nums">
              Showing <strong className="text-[#282C28]">{displayedProducts.length}</strong> of{' '}
              <strong className="text-[#282C28]">{filteredProducts.length}</strong> pieces
            </p>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-[#244B37] font-medium hover:underline"
              >
                Clear all filters
              </button>
            )}
          </div>

          {catalogLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-xl border border-[#282C28]/8 overflow-hidden animate-pulse"
                >
                  <div className="aspect-[4/3] bg-[#EFECE4]" />
                  <div className="p-5 space-y-3">
                    <div className="h-3 w-20 bg-[#EFECE4] rounded" />
                    <div className="h-4 w-4/5 bg-[#EFECE4] rounded" />
                    <div className="h-4 w-1/3 bg-[#EFECE4] rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : displayedProducts.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#282C28]/8 p-12 text-center space-y-3">
              <Filter className="w-8 h-8 text-[#5C645C] mx-auto stroke-[1.5]" />
              <h2 className="font-display text-2xl font-semibold text-[#282C28]">
                No matching specimens found
              </h2>
              <p className="text-sm text-[#5C645C] max-w-md mx-auto">
                Adjust your light, vessel material, or price filters to discover other pieces in the collection.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-2 px-5 py-2.5 rounded-lg bg-[#244B37] text-[#F7F5EF] text-xs font-semibold"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {displayedProducts.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {visibleCount < filteredProducts.length && (
                <div className="mt-10 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + 9)}
                    className="px-6 py-3 rounded-lg border border-[#244B37] text-[#244B37] text-sm font-semibold hover:bg-[#244B37] hover:text-[#F7F5EF] transition-colors"
                  >
                    Load More ({filteredProducts.length - visibleCount} remaining)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#282C28]/45"
            onClick={() => setMobileFiltersOpen(false)}
          />
          <div className="relative w-full max-w-xs bg-[#F7F5EF] h-full overflow-y-auto p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-2xl font-semibold text-[#282C28]">Filters</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
                className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-[#EFECE4]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <FilterPanel />
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="mt-6 w-full py-3 rounded-lg bg-[#244B37] text-[#F7F5EF] text-sm font-semibold"
            >
              Show {filteredProducts.length} Results
            </button>
          </div>
        </div>
      )}
    </main>
  );
};
