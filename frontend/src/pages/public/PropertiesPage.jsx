import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AutoComplete,
  Select,
  InputNumber,
  Button,
  Pagination,
  Empty,
  Spin,
  Switch,
  Drawer,
  Tag,
} from 'antd';
import { Search, SlidersHorizontal, RotateCcw, Box } from 'lucide-react';
import { api } from '../../services/api';
import { PropertyCard } from '../../components/property/PropertyCard';

const CATEGORIES = [
  'All',
  'Residential',
  'Apartment',
  'Independent House',
  'Villa',
  'Studio Apartment',
  'PG Accommodation',
  'Commercial',
  'Land & Plots',
];

const INITIAL_FILTERS = {
  keyword: '',
  city: 'All',
  locality: '',
  category: 'All',
  listingType: 'all',
  bhk: 'All',
  furnishing: 'All',
  availability: 'All',
  minPrice: '',
  maxPrice: '',
  has3d: false,
  budget: false,
  featured: false,
  popular: false,
  family: false,
  student: false,
  premium: false,
  commercial: false,
  sort: 'newest',
  page: 1,
};

export function PropertiesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => {
    const f = { ...INITIAL_FILTERS };
    searchParams.forEach((v, k) => {
      if (['has3d', 'budget', 'featured', 'popular', 'family', 'student', 'premium', 'commercial'].includes(k)) {
        f[k] = v === 'true';
      } else if (k === 'page') {
        f.page = Number(v) || 1;
      } else if (k in f) {
        f[k] = v;
      }
    });
    return f;
  });

  const [properties, setProperties] = useState([]);
  const [cities, setCities] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Sync URL query params back into state when navigating via Navbar links
  useEffect(() => {
    const next = { ...INITIAL_FILTERS };
    searchParams.forEach((v, k) => {
      if (['has3d', 'budget', 'featured', 'popular', 'family', 'student', 'premium', 'commercial'].includes(k)) {
        next[k] = v === 'true';
      } else if (k === 'page') {
        next.page = Number(v) || 1;
      } else if (k in next) {
        next[k] = v;
      }
    });
    setFilters(next);
  }, [searchParams]);

  useEffect(() => {
    api
      .get('/properties/meta/stats')
      .then(({ data }) => setCities(['All', ...(data.cities || [])]))
      .catch(() => {});
  }, []);

  const fetchList = useCallback(async (activeFilters) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      qs.set('page', String(activeFilters.page || 1));
      qs.set('limit', '12');
      qs.set('sort', activeFilters.sort || 'newest');

      if (activeFilters.keyword) qs.set('keyword', activeFilters.keyword);
      if (activeFilters.city && activeFilters.city !== 'All') qs.set('city', activeFilters.city);
      if (activeFilters.locality) qs.set('locality', activeFilters.locality);
      if (activeFilters.category && activeFilters.category !== 'All') qs.set('category', activeFilters.category);
      if (activeFilters.listingType && activeFilters.listingType !== 'all') qs.set('listingType', activeFilters.listingType);
      if (activeFilters.bhk && activeFilters.bhk !== 'All') qs.set('bhk', activeFilters.bhk);
      if (activeFilters.furnishing && activeFilters.furnishing !== 'All') qs.set('furnishing', activeFilters.furnishing);
      if (activeFilters.availability && activeFilters.availability !== 'All') qs.set('availability', activeFilters.availability);
      if (activeFilters.minPrice !== '' && activeFilters.minPrice !== null) qs.set('minPrice', String(activeFilters.minPrice));
      if (activeFilters.maxPrice !== '' && activeFilters.maxPrice !== null) qs.set('maxPrice', String(activeFilters.maxPrice));

      ['has3d', 'budget', 'featured', 'popular', 'family', 'student', 'premium', 'commercial'].forEach((flag) => {
        if (activeFilters[flag]) qs.set(flag, 'true');
      });

      const { data } = await api.get(`/properties?${qs.toString()}`);
      setProperties(data.properties || []);
      setPagination(data.pagination || { page: 1, limit: 12, total: 0, totalPages: 1 });
    } catch {
      setProperties([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchList(filters);
  }, [filters, fetchList]);

  const applyFilterPatch = (patch, resetPage = true) => {
    const merged = { ...filters, ...patch, page: resetPage ? 1 : patch.page || filters.page };
    const qs = new URLSearchParams();
    Object.entries(merged).forEach(([k, v]) => {
      if (v === '' || v === null || v === undefined || v === false || v === 'All' || v === 'all') return;
      if (k === 'page' && v === 1) return;
      if (k === 'sort' && v === 'newest') return;
      qs.set(k, String(v));
    });
    setSearchParams(qs);
  };

  const clearAllFilters = () => {
    setSearchParams({});
  };

  const handleSuggest = async (val) => {
    setFilters((f) => ({ ...f, keyword: val }));
    if (!val.trim()) {
      setSuggestions([]);
      return;
    }
    try {
      const { data } = await api.get(`/properties/suggestions?q=${encodeURIComponent(val)}`);
      const opts = [
        ...(data.cities || []).map((c) => ({ value: c, label: `City: ${c}` })),
        ...(data.localities || []).map((l) => ({ value: l.split(',')[0], label: `Locality: ${l}` })),
        ...(data.titles || []).slice(0, 3).map((t) => ({ value: t.title, label: t.title })),
      ];
      setSuggestions(opts);
    } catch {
      setSuggestions([]);
    }
  };

  const filterForm = (
    <div className="space-y-4">
      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1.5">Listing Type</label>
        <Select
          className="w-full"
          value={filters.listingType}
          onChange={(v) => applyFilterPatch({ listingType: v })}
          options={[
            { label: 'Rent & Sale', value: 'all' },
            { label: 'For Rent', value: 'rent' },
            { label: 'For Sale', value: 'sale' },
          ]}
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1.5">City</label>
        <Select
          className="w-full"
          showSearch
          value={filters.city}
          onChange={(v) => applyFilterPatch({ city: v })}
          options={cities.map((c) => ({ label: c === 'All' ? 'All Cities' : c, value: c }))}
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1.5">Category</label>
        <Select
          className="w-full"
          value={filters.category}
          onChange={(v) => applyFilterPatch({ category: v, commercial: false })}
          options={CATEGORIES.map((c) => ({ label: c === 'All' ? 'All Categories' : c, value: c }))}
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1.5">BHK Configuration</label>
        <Select
          className="w-full"
          value={filters.bhk}
          onChange={(v) => applyFilterPatch({ bhk: v })}
          options={['All', 'Studio', '1 BHK', '2 BHK', '3 BHK', '4+ BHK', 'N/A'].map((v) => ({
            label: v === 'All' ? 'Any BHK' : v,
            value: v,
          }))}
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1.5">Furnishing Status</label>
        <Select
          className="w-full"
          value={filters.furnishing}
          onChange={(v) => applyFilterPatch({ furnishing: v })}
          options={['All', 'Unfurnished', 'Semi-Furnished', 'Furnished'].map((v) => ({
            label: v === 'All' ? 'Any Furnishing' : v,
            value: v,
          }))}
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1.5">Availability</label>
        <Select
          className="w-full"
          value={filters.availability}
          onChange={(v) => applyFilterPatch({ availability: v })}
          options={['All', 'Available', 'Rented', 'Sold', 'Unavailable'].map((v) => ({
            label: v === 'All' ? 'Any Status' : v,
            value: v,
          }))}
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1.5">Price Range (₹)</label>
        <div className="grid grid-cols-2 gap-2">
          <InputNumber
            placeholder="Min"
            min={0}
            className="!w-full"
            value={filters.minPrice === '' ? null : Number(filters.minPrice)}
            onChange={(val) => applyFilterPatch({ minPrice: val ?? '' })}
          />
          <InputNumber
            placeholder="Max"
            min={0}
            className="!w-full"
            value={filters.maxPrice === '' ? null : Number(filters.maxPrice)}
            onChange={(val) => applyFilterPatch({ maxPrice: val ?? '' })}
          />
        </div>
      </div>

      <div className="pt-2 border-t border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <Box size={14} className="text-teal-600" /> 3D Tour Available
          </span>
          <Switch checked={filters.has3d} onChange={(checked) => applyFilterPatch({ has3d: checked })} size="small" />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-700">Budget Friendly</span>
          <Switch checked={filters.budget} onChange={(checked) => applyFilterPatch({ budget: checked })} size="small" />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-700">Student / PG</span>
          <Switch checked={filters.student} onChange={(checked) => applyFilterPatch({ student: checked })} size="small" />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-700">Family Friendly</span>
          <Switch checked={filters.family} onChange={(checked) => applyFilterPatch({ family: checked })} size="small" />
        </div>
      </div>

      <Button block icon={<RotateCcw size={14} />} onClick={clearAllFilters}>
        Clear All Filters
      </Button>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header & Search */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 mb-6 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0f2942]">
              Explore Properties
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Showing <span className="font-semibold text-[#0f2942]">{pagination.total}</span>{' '}
              approved listings matching your search
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              className="lg:hidden"
              icon={<SlidersHorizontal size={15} />}
              onClick={() => setMobileFilterOpen(true)}
            >
              Filters
            </Button>
            <Select
              value={filters.sort}
              onChange={(v) => applyFilterPatch({ sort: v })}
              className="w-44"
              options={[
                { label: 'Newest Listings', value: 'newest' },
                { label: 'Price: Low to High', value: 'price_asc' },
                { label: 'Price: High to Low', value: 'price_desc' },
              ]}
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <AutoComplete
            value={filters.keyword}
            options={suggestions}
            onSearch={handleSuggest}
            onSelect={(val) => applyFilterPatch({ keyword: val })}
            placeholder="Search by keyword, city, locality, or property ID (e.g., RN-1001)..."
            className="flex-1"
            size="large"
          />
          <Button
            type="primary"
            size="large"
            icon={<Search size={16} />}
            onClick={() => applyFilterPatch({ keyword: filters.keyword })}
            className="!bg-[#0d9488] hover:!bg-[#0f766e]"
          >
            Search
          </Button>
        </div>

        {/* Active filter pills */}
        <div className="flex flex-wrap gap-2 mt-3">
          {filters.has3d && <Tag closable onClose={() => applyFilterPatch({ has3d: false })} color="cyan">3D Tour</Tag>}
          {filters.budget && <Tag closable onClose={() => applyFilterPatch({ budget: false })} color="green">Budget Friendly</Tag>}
          {filters.featured && <Tag closable onClose={() => applyFilterPatch({ featured: false })} color="blue">Featured</Tag>}
          {filters.popular && <Tag closable onClose={() => applyFilterPatch({ popular: false })} color="geekblue">Popular</Tag>}
          {filters.family && <Tag closable onClose={() => applyFilterPatch({ family: false })} color="purple">Family Friendly</Tag>}
          {filters.student && <Tag closable onClose={() => applyFilterPatch({ student: false })} color="orange">Student / PG</Tag>}
          {filters.premium && <Tag closable onClose={() => applyFilterPatch({ premium: false })} color="gold">Premium</Tag>}
          {filters.commercial && <Tag closable onClose={() => applyFilterPatch({ commercial: false })} color="volcano">Commercial &amp; Plots</Tag>}
        </div>
      </div>

      {/* Main layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <aside className="hidden lg:block lg:col-span-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sticky top-20 shadow-xs">
            <h3 className="font-display font-bold text-[#0f2942] mb-4 flex items-center gap-2">
              <SlidersHorizontal size={16} className="text-teal-600" />
              Filter Properties
            </h3>
            {filterForm}
          </div>
        </aside>

        <div className="lg:col-span-9">
          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center">
              <Spin size="large" tip="Searching properties..." />
            </div>
          ) : properties.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-14 text-center">
              <Empty description="No properties found matching your filters.">
                <Button type="primary" onClick={clearAllFilters}>
                  Reset All Filters
                </Button>
              </Empty>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {properties.map((p) => (
                  <PropertyCard key={p._id} property={p} />
                ))}
              </div>
              {pagination.totalPages > 1 && (
                <div className="mt-8 flex justify-center">
                  <Pagination
                    current={pagination.page}
                    total={pagination.total}
                    pageSize={pagination.limit}
                    onChange={(page) => {
                      applyFilterPatch({ page }, false);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    showSizeChanger={false}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <Drawer
        title="Filter Properties"
        placement="left"
        onClose={() => setMobileFilterOpen(false)}
        open={mobileFilterOpen}
        width={300}
      >
        {filterForm}
      </Drawer>
    </div>
  );
}
