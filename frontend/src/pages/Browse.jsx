import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Search, Filter, Sparkles, Layers, SlidersHorizontal, ArrowLeft, ArrowRight } from 'lucide-react';
import { api } from '../lib/api';
import ListingCard from '../components/ListingCard';
import { Input, Select, Button, Skeleton, EmptyState, ErrorState, Badge } from '../components/ui';

export default function Browse({ setView, setSelectedListingId, initialQuery = '', initialCategory = 'all' }) {
  // Read initial params from URL if present
  const getUrlParams = () => {
    const params = new URLSearchParams(window.location.search);
    return {
      q: params.get('q') || initialQuery || '',
      category: params.get('category') || initialCategory || 'all',
      type: params.get('type') || 'all',
      sort: params.get('sort') || 'newest',
      page: parseInt(params.get('page'), 10) || 1
    };
  };

  const initialParams = getUrlParams();
  const [searchQuery, setSearchQuery] = useState(initialParams.q);
  const [debouncedQuery, setDebouncedQuery] = useState(initialParams.q);
  const [selectedCategory, setSelectedCategory] = useState(initialParams.category);
  const [selectedType, setSelectedType] = useState(initialParams.type);
  const [selectedSort, setSelectedSort] = useState(initialParams.sort);
  const [currentPage, setCurrentPage] = useState(initialParams.page);

  const [items, setItems] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Debounce search query changes by 400ms
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Sync state to URL query params
  const updateUrlParams = useCallback((paramsObj) => {
    const searchParams = new URLSearchParams();
    if (paramsObj.q) searchParams.set('q', paramsObj.q);
    if (paramsObj.category && paramsObj.category !== 'all') searchParams.set('category', paramsObj.category);
    if (paramsObj.type && paramsObj.type !== 'all') searchParams.set('type', paramsObj.type);
    if (paramsObj.sort && paramsObj.sort !== 'newest') searchParams.set('sort', paramsObj.sort);
    if (paramsObj.page && paramsObj.page > 1) searchParams.set('page', paramsObj.page.toString());

    const newUrl = `${window.location.pathname}${searchParams.toString() ? '?' + searchParams.toString() : ''}`;
    window.history.replaceState(null, '', newUrl);
  }, []);

  // Fetch listings from API
  const fetchListings = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (debouncedQuery.trim()) params.append('q', debouncedQuery.trim());
      if (selectedCategory !== 'all') params.append('category', selectedCategory);
      if (selectedType !== 'all') params.append('type', selectedType);
      if (selectedSort) params.append('sort', selectedSort);
      params.append('page', currentPage.toString());
      params.append('limit', '12');

      const data = await api(`/api/listings?${params.toString()}`);
      const itemList = data.items || data.listings || [];
      
      setItems(itemList);
      setTotalItems(data.total || itemList.length);
      setTotalPages(data.pages || Math.ceil((data.total || itemList.length) / 12) || 1);

      updateUrlParams({
        q: debouncedQuery,
        category: selectedCategory,
        type: selectedType,
        sort: selectedSort,
        page: currentPage
      });
    } catch (err) {
      console.error('Failed to load listings:', err);
      setError(err.message || 'Failed to fetch listings');
    } finally {
      setLoading(false);
    }
  }, [debouncedQuery, selectedCategory, selectedType, selectedSort, currentPage, updateUrlParams]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  // Reset pagination on filter change
  const handleCategoryChange = (catId) => {
    setSelectedCategory(catId);
    setCurrentPage(1);
  };

  const handleTypeChange = (e) => {
    setSelectedType(e.target.value);
    setCurrentPage(1);
  };

  const handleSortChange = (e) => {
    setSelectedSort(e.target.value);
    setCurrentPage(1);
  };

  const handleSelectListing = (id) => {
    if (setSelectedListingId) setSelectedListingId(id);
    if (setView) setView('listing-detail', { id });
  };

  const categories = [
    { id: 'all', label: 'All Services', icon: '🔍' },
    { id: 'design', label: 'Design & Creative', icon: '🎨' },
    { id: 'development', label: 'Development', icon: '💻' },
    { id: 'marketing', label: 'Marketing', icon: '📈' },
    { id: 'writing', label: 'Writing & Translation', icon: '✍️' },
    { id: 'business', label: 'Business', icon: '💼' },
    { id: 'other', label: 'Other', icon: '🔧' }
  ];

  return (
    <div className="min-h-screen bg-gray-50/50 pb-16">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white py-12 px-4 shadow-md mb-8">
        <div className="max-w-7xl mx-auto text-center">
          <Badge variant="warning" size="sm" className="mb-3 inline-flex bg-white/20 text-white border-white/30 backdrop-blur-xs">
            <Sparkles className="w-3.5 h-3.5 mr-1" /> Explore SkillSwap Marketplace
          </Badge>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight mb-4">
            Discover Services & Skill Swaps
          </h1>
          <p className="text-blue-100 max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
            Find talented freelancers for paid projects or offer your skills in trade.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Search & Filter Toolbar */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-8 space-y-6">
          {/* Main Search Input */}
          <div className="flex flex-col md:flex-row gap-4 items-center">
            <div className="flex-1 w-full">
              <Input
                placeholder="Search by keyword, skill, title, or tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                icon={Search}
                className="py-3 text-base"
              />
            </div>

            <div className="flex flex-wrap sm:flex-nowrap gap-3 w-full md:w-auto">
              <Select
                value={selectedType}
                onChange={handleTypeChange}
                className="min-w-[150px]"
              >
                <option value="all">All Types</option>
                <option value="paid">💰 Paid</option>
                <option value="barter">🤝 Barter</option>
                <option value="credit">⭐ Credit</option>
              </Select>

              <Select
                value={selectedSort}
                onChange={handleSortChange}
                className="min-w-[150px]"
              >
                <option value="newest">🆕 Newest First</option>
                <option value="popular">🔥 Most Popular</option>
              </Select>
            </div>
          </div>

          {/* Category Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleCategoryChange(cat.id)}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Results Header */}
        <div className="flex items-center justify-between mb-6">
          <p className="text-sm font-semibold text-gray-600">
            {loading ? (
              'Searching listings...'
            ) : (
              <>Showing <span className="text-gray-900 font-bold">{totalItems}</span> listings</>
            )}
          </p>
          {debouncedQuery && (
            <Badge variant="secondary" size="sm">
              Search: "{debouncedQuery}"
            </Badge>
          )}
        </div>

        {/* Main Content Area */}
        {error ? (
          <ErrorState
            title="Failed to load listings"
            description={error}
            onRetry={fetchListings}
          />
        ) : loading ? (
          /* Skeleton Loader Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm space-y-4">
                <div className="flex justify-between items-center">
                  <Skeleton width="80px" height="24px" />
                  <Skeleton width="60px" height="24px" />
                </div>
                <Skeleton width="75%" height="24px" />
                <Skeleton width="100%" height="16px" />
                <Skeleton width="90%" height="16px" />
                <div className="pt-4 border-t border-gray-100 flex justify-between items-center">
                  <Skeleton variant="circular" width="40px" height="40px" />
                  <Skeleton width="100px" height="24px" />
                </div>
              </div>
            ))}
          </div>
        ) : items.length === 0 ? (
          /* Empty State */
          <EmptyState
            icon={Layers}
            title="No listings found"
            description="We couldn't find any services matching your filters. Try clearing your search or picking a different category."
            action={
              <Button
                variant="primary"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setSelectedType('all');
                  setSelectedSort('newest');
                  setCurrentPage(1);
                }}
              >
                Reset All Filters
              </Button>
            }
          />
        ) : (
          /* Listing Cards Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((listing) => (
              <ListingCard
                key={listing._id}
                listing={listing}
                onSelect={handleSelectListing}
              />
            ))}
          </div>
        )}

        {/* Pagination Controls */}
        {!loading && !error && totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 mt-12">
            <Button
              variant="secondary"
              size="sm"
              icon={ArrowLeft}
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
            >
              Previous
            </Button>

            <span className="text-sm font-semibold text-gray-700 px-3">
              Page {currentPage} of {totalPages}
            </span>

            <Button
              variant="secondary"
              size="sm"
              icon={ArrowRight}
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
            >
              Next
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
