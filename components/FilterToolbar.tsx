'use client';

import { useState } from 'react';
import { Search, X, SlidersHorizontal, RotateCcw } from 'lucide-react';
import {
  DIMENSION_PRESETS,
  PRICE_PRESETS,
  formatInrPrice,
} from '@/lib/plots-data';
import type {
  ApprovalAuthority,
  AvailabilityStatus,
  FacingDirection,
  FilterState,
  PlotCategory,
  SortOption,
} from '@/lib/types';

interface FilterToolbarProps {
  cities: string[];
  filters: FilterState;
  onChange: (next: Partial<FilterState>) => void;
  onReset: () => void;
  resultCount: number;
  totalCount: number;
}

const CATEGORIES: ('All' | PlotCategory)[] = [
  'All',
  'Gated Community',
  'Residential',
  'Commercial',
];

const APPROVALS: ('All' | ApprovalAuthority)[] = [
  'All',
  'DTCP',
  'RERA',
  'CMDA',
  'BMRDA',
  'HMDA',
];

const AVAILABILITIES: ('All' | AvailabilityStatus)[] = [
  'All',
  'Available',
  'Limited',
  'Sold Out',
];

const FACINGS: ('All' | FacingDirection)[] = [
  'All',
  'East',
  'North',
  'West',
  'South',
  'North-East Corner',
  'South-East Corner',
];

export function FilterToolbar({
  cities,
  filters,
  onChange,
  onReset,
  resultCount,
  totalCount,
}: FilterToolbarProps) {
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  const hasAdvancedActive =
    filters.approval !== 'All' ||
    filters.availability !== 'All' ||
    filters.dimensionPreset !== 'All Sizes' ||
    filters.facing !== 'All' ||
    filters.minAreaSqFt > 0 ||
    filters.maxAreaSqFt < 5000;

  const hasActiveFilters =
    filters.searchQuery.trim() !== '' ||
    filters.city !== 'All Cities' ||
    filters.category !== 'All' ||
    filters.minPriceLakhs > 0 ||
    filters.maxPriceLakhs < 250 ||
    hasAdvancedActive;

  const activePresetLabel =
    PRICE_PRESETS.find(
      (p) => p.min === filters.minPriceLakhs && p.max === filters.maxPriceLakhs
    )?.label ??
    `${formatInrPrice(filters.minPriceLakhs)} – ${formatInrPrice(filters.maxPriceLakhs)}`;

  return (
    <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4 space-y-3.5 shrink-0">
      {/* Row 1: Title & Search */}
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-4">
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Explore Plots
          </h1>
          <span className="text-xs sm:text-sm text-slate-500 tabular-nums whitespace-nowrap shrink-0">
            {resultCount} of {totalCount} layouts
          </span>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={filters.searchQuery}
            onChange={(e) => onChange({ searchQuery: e.target.value })}
            placeholder="Search by city, locality, project or approval (e.g. Coimbatore, DTCP)"
            aria-label="Search plots by city, location or project"
            className="w-full h-11 pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 bg-white border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 transition-colors"
          />
          {filters.searchQuery && (
            <button
              type="button"
              onClick={() => onChange({ searchQuery: '' })}
              aria-label="Clear search query"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Plot Category Segmented Controls (Land Plots Only - REQ-006, REQ-008) */}
      <div
        role="group"
        aria-label="Filter by plot category"
        className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
      >
        {CATEGORIES.map((cat) => {
          const active = filters.category === cat;
          const label = cat === 'All' ? 'All Plots' : cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onChange({ category: cat })}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
                active
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : 'bg-slate-100 text-slate-700 border border-transparent hover:bg-slate-200/70'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Row 3: Primary Accessibility Filters — Location, Budget, Dimensions/Facing Drawer */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
        <div className="sm:col-span-4">
          <label htmlFor="filter-city" className="sr-only">
            Filter by Location
          </label>
          <select
            id="filter-city"
            value={filters.city}
            onChange={(e) => onChange({ city: e.target.value })}
            className="w-full h-10 px-3 text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-700 focus:bg-white cursor-pointer"
          >
            {cities.map((city) => (
              <option key={city} value={city}>
                {city === 'All Cities' ? 'Location: All Cities' : city}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-5">
          <label htmlFor="filter-price" className="sr-only">
            Filter by Price Range
          </label>
          <select
            id="filter-price"
            value={`${filters.minPriceLakhs}-${filters.maxPriceLakhs}`}
            onChange={(e) => {
              const [minStr, maxStr] = e.target.value.split('-');
              onChange({
                minPriceLakhs: Number(minStr),
                maxPriceLakhs: Number(maxStr),
              });
            }}
            className="w-full h-10 px-3 text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-700 focus:bg-white tabular-nums cursor-pointer"
          >
            {PRICE_PRESETS.map((preset) => (
              <option
                key={preset.label}
                value={`${preset.min}-${preset.max}`}
              >
                Budget: {preset.label}
              </option>
            ))}
            {!PRICE_PRESETS.some(
              (p) =>
                p.min === filters.minPriceLakhs && p.max === filters.maxPriceLakhs
            ) && (
              <option value={`${filters.minPriceLakhs}-${filters.maxPriceLakhs}`}>
                Budget: {activePresetLabel}
              </option>
            )}
          </select>
        </div>

        <div className="sm:col-span-3 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowMoreFilters((prev) => !prev)}
            aria-expanded={showMoreFilters}
            className={`w-full h-10 px-3 inline-flex items-center justify-center gap-1.5 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 ${
              showMoreFilters || hasAdvancedActive
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
            <span>Filters</span>
          </button>
        </div>
      </div>

      {/* Expandable Granular Filters (REQ-009: budget, dimensions, area, facing, approval, availability) */}
      {showMoreFilters && (
        <div className="pt-3 border-t border-slate-100 space-y-3.5">
          {/* Custom Min/Max Price Slider */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                <label htmlFor="min-price-range">Min Budget</label>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  {filters.minPriceLakhs === 0
                    ? '₹0'
                    : formatInrPrice(filters.minPriceLakhs)}
                </span>
              </div>
              <input
                id="min-price-range"
                type="range"
                min={0}
                max={200}
                step={5}
                value={filters.minPriceLakhs}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onChange({
                    minPriceLakhs: val,
                    maxPriceLakhs: Math.max(val + 10, filters.maxPriceLakhs),
                  });
                }}
                className="w-full accent-emerald-700 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                <label htmlFor="max-price-range">Max Budget</label>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  {filters.maxPriceLakhs >= 250
                    ? '₹2.5 Cr+'
                    : formatInrPrice(filters.maxPriceLakhs)}
                </span>
              </div>
              <input
                id="max-price-range"
                type="range"
                min={20}
                max={250}
                step={5}
                value={filters.maxPriceLakhs}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onChange({
                    maxPriceLakhs: val,
                    minPriceLakhs: Math.min(filters.minPriceLakhs, val - 10),
                  });
                }}
                className="w-full accent-emerald-700 cursor-pointer"
              />
            </div>
          </div>

          {/* Plot Dimensions, Area & Facing */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label
                htmlFor="filter-dimensions"
                className="block text-xs text-slate-500 mb-1"
              >
                Plot Dimensions
              </label>
              <select
                id="filter-dimensions"
                value={filters.dimensionPreset}
                onChange={(e) => onChange({ dimensionPreset: e.target.value })}
                className="w-full h-9 px-2.5 text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-700 cursor-pointer"
              >
                {DIMENSION_PRESETS.map((dim) => (
                  <option key={dim} value={dim}>
                    {dim}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-facing"
                className="block text-xs text-slate-500 mb-1"
              >
                Facing Direction
              </label>
              <select
                id="filter-facing"
                value={filters.facing}
                onChange={(e) =>
                  onChange({ facing: e.target.value as 'All' | FacingDirection })
                }
                className="w-full h-9 px-2.5 text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-700 cursor-pointer"
              >
                {FACINGS.map((f) => (
                  <option key={f} value={f}>
                    {f === 'All' ? 'Any Facing' : f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-area"
                className="block text-xs text-slate-500 mb-1"
              >
                Plot Area (sq.ft.)
              </label>
              <select
                id="filter-area"
                value={`${filters.minAreaSqFt}-${filters.maxAreaSqFt}`}
                onChange={(e) => {
                  const [minA, maxA] = e.target.value.split('-');
                  onChange({
                    minAreaSqFt: Number(minA),
                    maxAreaSqFt: Number(maxA),
                  });
                }}
                className="w-full h-9 px-2.5 text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-700 cursor-pointer tabular-nums"
              >
                <option value="0-5000">Any Area</option>
                <option value="0-1300">Up to 1,300 sq.ft.</option>
                <option value="1200-2000">1,200 – 2,000 sq.ft.</option>
                <option value="2000-5000">2,000+ sq.ft.</option>
              </select>
            </div>
          </div>

          {/* Approval, Availability, Sort */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label
                htmlFor="filter-approval"
                className="block text-xs text-slate-500 mb-1"
              >
                Approval Authority
              </label>
              <select
                id="filter-approval"
                value={filters.approval}
                onChange={(e) =>
                  onChange({
                    approval: e.target.value as 'All' | ApprovalAuthority,
                  })
                }
                className="w-full h-9 px-2.5 text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-700 cursor-pointer"
              >
                {APPROVALS.map((app) => (
                  <option key={app} value={app}>
                    {app === 'All' ? 'All Approvals' : app}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-availability"
                className="block text-xs text-slate-500 mb-1"
              >
                Availability
              </label>
              <select
                id="filter-availability"
                value={filters.availability}
                onChange={(e) =>
                  onChange({
                    availability: e.target.value as 'All' | AvailabilityStatus,
                  })
                }
                className="w-full h-9 px-2.5 text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-700 cursor-pointer"
              >
                {AVAILABILITIES.map((avail) => (
                  <option key={avail} value={avail}>
                    {avail === 'All' ? 'Any Status' : avail}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-sort"
                className="block text-xs text-slate-500 mb-1"
              >
                Sort Order
              </label>
              <select
                id="filter-sort"
                value={filters.sortBy}
                onChange={(e) =>
                  onChange({ sortBy: e.target.value as SortOption })
                }
                className="w-full h-9 px-2.5 text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-700 cursor-pointer"
              >
                <option value="featured">Featured First</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="area-desc">Plot Size: Largest</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Active Filter Summary & Reset */}
      {hasActiveFilters && (
        <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
          <span className="truncate">
            Active: {filters.city} · {activePresetLabel}
            {filters.dimensionPreset !== 'All Sizes' ? ` · ${filters.dimensionPreset}` : ''}
            {filters.facing !== 'All' ? ` · ${filters.facing}` : ''}
            {filters.approval !== 'All' ? ` · ${filters.approval}` : ''}
          </span>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-emerald-700 hover:text-emerald-900 font-medium whitespace-nowrap shrink-0 ml-3 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      )}
    </div>
  );
}
