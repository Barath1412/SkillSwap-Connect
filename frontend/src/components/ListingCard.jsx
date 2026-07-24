import React from 'react';
import { Star, Clock, Eye, ArrowRight, DollarSign, Users } from 'lucide-react';
import { Card, Badge, Avatar, Button } from './ui';

export default function ListingCard({ listing, onSelect, className = '' }) {
  if (!listing) return null;

  const getTypeBadge = (type) => {
    switch (type) {
      case 'barter':
        return { variant: 'success', label: '🤝 Barter', icon: Users };
      case 'credit':
        return { variant: 'warning', label: '⭐ Credit', icon: Star };
      case 'paid':
      default:
        return { variant: 'primary', label: '💰 Paid', icon: DollarSign };
    }
  };

  const getPricingDisplay = () => {
    if (listing.type === 'paid') {
      if (listing.pricing) {
        const prices = [
          listing.pricing.basic?.price,
          listing.pricing.standard?.price,
          listing.pricing.premium?.price
        ].filter(p => typeof p === 'number' && p > 0);

        if (prices.length > 0) {
          const min = Math.min(...prices);
          const max = Math.max(...prices);
          return min === max ? `$${min}` : `$${min} - $${max}`;
        }
      }
      if (listing.price > 0) {
        return `$${listing.price}`;
      }
      return 'Paid Service';
    }
    if (listing.type === 'barter') return 'Skill Exchange';
    if (listing.type === 'credit') return 'Skill Credits';
    return 'Free / Custom';
  };

  const badgeInfo = getTypeBadge(listing.type);
  const skillsList = listing.skillsOffered || [];

  return (
    <Card
      className={`group flex flex-col justify-between p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl border-gray-100 ${className}`}
    >
      <div>
        {/* Top Header: Category & Type Badge */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <Badge variant="secondary" size="sm" className="capitalize">
            {listing.category || 'Other'}
          </Badge>
          <Badge variant={badgeInfo.variant} size="sm">
            {badgeInfo.label}
          </Badge>
        </div>

        {/* Title */}
        <h3
          onClick={() => onSelect?.(listing._id)}
          className="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-2 cursor-pointer mb-2"
        >
          {listing.title}
        </h3>

        {/* Description */}
        <p className="text-sm text-gray-600 line-clamp-3 mb-4 leading-relaxed">
          {listing.description}
        </p>

        {/* Skills Offered */}
        {skillsList.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-5">
            {skillsList.slice(0, 3).map((skill, idx) => (
              <span
                key={idx}
                className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-gray-100 text-gray-700"
              >
                {skill}
              </span>
            ))}
            {skillsList.length > 3 && (
              <span className="text-xs text-gray-400 font-medium self-center">
                +{skillsList.length - 3} more
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="pt-4 border-t border-gray-100 mt-auto">
        <div className="flex items-center justify-between mb-4">
          {/* Owner Info */}
          <div className="flex items-center space-x-2.5">
            <Avatar
              name={listing.owner?.name}
              src={listing.owner?.avatar}
              size="sm"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-gray-900 truncate max-w-[110px]">
                {listing.owner?.name || 'SkillSwapper'}
              </p>
              <div className="flex items-center text-[11px] text-gray-500">
                <Star className="w-3 h-3 text-amber-400 fill-amber-400 mr-0.5" />
                <span>{listing.owner?.rating || '5.0'}</span>
              </div>
            </div>
          </div>

          {/* Pricing & Views */}
          <div className="text-right">
            <div className="text-base font-extrabold text-gray-900">
              {getPricingDisplay()}
            </div>
            <div className="flex items-center justify-end text-[11px] text-gray-400 mt-0.5">
              <Eye className="w-3 h-3 mr-1" />
              <span>{listing.views || 0} views</span>
            </div>
          </div>
        </div>

        {/* Details Button */}
        <Button
          variant="secondary"
          size="sm"
          className="w-full justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors"
          onClick={() => onSelect?.(listing._id)}
          icon={ArrowRight}
        >
          View Details
        </Button>
      </div>
    </Card>
  );
}
