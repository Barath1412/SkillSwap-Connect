import React, { useEffect, useState } from 'react';
import { Search, Filter, ArrowRight, Sparkles, TrendingUp, Award, Zap, Heart, Eye } from 'lucide-react';
import { api } from '../lib/api';
import ListingCard from '../components/ListingCard';
import { Button, Input, Skeleton, Badge } from '../components/ui';

export default function Home({ setView, setSelectedListingId, token, user }) {
  const [items, setItems] = useState([]);
  const [featuredItems, setFeaturedItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHomeData();
  }, []);

  async function loadHomeData() {
    try {
      setLoading(true);
      const data = await api('/api/listings?limit=6');
      const itemList = data.items || data.listings || [];
      setItems(itemList);

      // Load featured items if available
      try {
        const featured = await api('/api/listings?featured=true&limit=3');
        setFeaturedItems(featured.items || featured.listings || []);
      } catch {
        setFeaturedItems([]);
      }
    } catch (e) {
      console.error('Home page load error:', e);
    } finally {
      setLoading(false);
    }
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      if (setView) setView('browse', { q: searchQuery.trim() });
    } else {
      if (setView) setView('browse');
    }
  };

  const handleCategoryClick = (catId) => {
    if (setView) setView('browse', { category: catId });
  };

  const handleSelectListing = (id) => {
    if (setSelectedListingId) setSelectedListingId(id);
    if (setView) setView('listing-detail', { id });
  };

  const categories = [
    { id: 'design', name: 'Design & Creative', icon: '🎨', color: 'bg-pink-100 text-pink-700 hover:bg-pink-200' },
    { id: 'development', name: 'Development', icon: '💻', color: 'bg-blue-100 text-blue-700 hover:bg-blue-200' },
    { id: 'marketing', name: 'Marketing', icon: '📈', color: 'bg-green-100 text-green-700 hover:bg-green-200' },
    { id: 'writing', name: 'Writing & Translation', icon: '✍️', color: 'bg-purple-100 text-purple-700 hover:bg-purple-200' },
    { id: 'business', name: 'Business', icon: '💼', color: 'bg-amber-100 text-amber-700 hover:bg-amber-200' },
    { id: 'other', name: 'Other Services', icon: '🔧', color: 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200' }
  ];

  return (
    <div className="min-h-screen bg-gray-50/50">
      {/* Hero Section */}
      <div className="hero-section relative bg-gradient-to-r from-blue-700 via-indigo-700 to-purple-800 text-white">
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-28">
          <div className="text-center">
            <div className="mb-6">
              <span className="inline-flex items-center px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-white text-xs font-semibold">
                <Sparkles className="h-4 w-4 mr-1.5 text-yellow-300" />
                The Premier Freelancing & Skill Exchange Marketplace
              </span>
            </div>

            <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold mb-6 leading-tight tracking-tight">
              Connect, Swap, &{' '}
              <span className="bg-gradient-to-r from-yellow-300 to-orange-300 bg-clip-text text-transparent">
                Create Together
              </span>
            </h1>

            <p className="text-lg md:text-xl mb-10 text-blue-100 max-w-3xl mx-auto leading-relaxed">
              Earn for your expertise, barter skills directly with other creators, or build lasting professional partnerships.
            </p>

            {/* Quick Hero Search Box */}
            <form onSubmit={handleSearchSubmit} className="max-w-2xl mx-auto mb-10">
              <div className="flex flex-col sm:flex-row gap-2 bg-white/10 backdrop-blur-md p-2 rounded-2xl border border-white/20 shadow-2xl">
                <input
                  type="text"
                  placeholder="What skill or service are you looking for?"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 bg-white text-gray-900 placeholder-gray-400 px-4 py-3 rounded-xl text-sm focus:outline-none shadow-inner"
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  icon={Search}
                  className="w-full sm:w-auto"
                >
                  Search Gigs
                </Button>
              </div>
            </form>

            <div className="flex flex-wrap gap-4 justify-center">
              <Button
                variant="primary"
                size="lg"
                icon={TrendingUp}
                onClick={() => setView?.(user ? 'new' : 'register')}
                className="bg-white text-blue-700 hover:bg-blue-50 shadow-xl border-none font-bold"
              >
                {user ? 'Post a Project' : 'Start Earning Today'}
              </Button>
              <Button
                variant="outline"
                size="lg"
                icon={Eye}
                onClick={() => setView?.('browse')}
                className="border-white text-white hover:bg-white/10 font-bold"
              >
                Browse Services
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Explore Categories Section */}
      <div className="bg-white py-16 border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 mb-2">
              Explore Top Categories
            </h2>
            <p className="text-sm text-gray-600 max-w-xl mx-auto">
              Find qualified experts or trade your talents across diverse domains
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => handleCategoryClick(cat.id)}
                className={`p-6 rounded-2xl text-center transition-all duration-200 hover:-translate-y-1 ${cat.color} border border-transparent shadow-xs hover:shadow-md cursor-pointer`}
              >
                <div className="text-3xl mb-2">{cat.icon}</div>
                <div className="text-xs font-bold">{cat.name}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Featured Services Grid */}
      {featuredItems.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="flex justify-between items-center mb-8">
            <div>
              <Badge variant="warning" className="mb-2">Featured Picks</Badge>
              <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900">
                Featured Services
              </h2>
            </div>
            <Button variant="ghost" icon={ArrowRight} onClick={() => setView?.('browse')}>
              View All Featured
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredItems.map((listing) => (
              <ListingCard key={listing._id} listing={listing} onSelect={handleSelectListing} />
            ))}
          </div>
        </div>
      )}

      {/* Recent Listings Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-gray-900 mb-1">
              Recent Marketplace Listings
            </h2>
            <p className="text-sm text-gray-600">Discover fresh gigs and barter offers posted by our community</p>
          </div>
          <Button variant="outline" icon={ArrowRight} onClick={() => setView?.('browse')}>
            View All Services
          </Button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} height="280px" className="rounded-2xl" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((listing) => (
              <ListingCard key={listing._id} listing={listing} onSelect={handleSelectListing} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
