import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, MapPin, BedDouble, Maximize2, Sofa, Box, GraduationCap, Trees, Briefcase, TrainFront } from 'lucide-react';
import { useWishlist } from '../../context/WishlistContext';
import { resolveMediaUrl } from '../../services/api';
import { formatPriceLabel } from '../../utils/format';
import { triggerHaptic } from '../../utils/haptics';

function AdvantageChip({ item }) {
  const iconMap = {
    School: <GraduationCap size={11} className="text-sky-600" />,
    College: <GraduationCap size={11} className="text-sky-600" />,
    Park: <Trees size={11} className="text-emerald-600" />,
    'Office / IT Park': <Briefcase size={11} className="text-indigo-600" />,
    'Metro / Transit': <TrainFront size={11} className="text-teal-600" />,
  };
  return (
    <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
      {iconMap[item.type]}
      {item.type.replace(' / IT Park', '').replace(' / Transit', '')}
    </span>
  );
}

export function PropertyCard({ property }) {
  const { isWishlisted, toggleWishlist } = useWishlist();
  const saved = isWishlisted(property._id);
  const [popHeart, setPopHeart] = useState(false);
  const coverImage = resolveMediaUrl(property.images?.[0]?.url);
  const topAdvantages = (property.nearbyAdvantages || []).filter((a) =>
    ['School', 'Park', 'Office / IT Park', 'Metro / Transit', 'College'].includes(a.type)
  ).slice(0, 3);

  return (
    <div className="group bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-xl hover:border-amber-300 rn-bounce rn-interactive flex flex-col">
      {/* Image */}
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <Link to={`/properties/${property._id}`} className="block w-full h-full">
          <img
            src={coverImage}
            alt={property.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            onError={(e) => {
              e.currentTarget.src = '/images/apartment-ext-1.jpg';
            }}
          />
        </Link>

        {/* Top badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 max-w-[78%]">
          <span
            className={`text-[11px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full shadow-xs ${
              property.listingType === 'sale'
                ? 'bg-[#0f2942] text-white'
                : 'bg-[#0d9488] text-white'
            }`}
          >
            {property.listingType === 'sale' ? 'For Sale' : 'For Rent'}
          </span>
          {property.model3D?.available && (
            <Link
              to={`/properties/${property._id}?view=3d`}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/95 hover:bg-[#0f2942] text-[#0f2942] hover:text-white shadow-xs transition-colors"
            >
              <Box size={12} className="text-teal-600" />
              360° 3D
            </Link>
          )}
          {property.isBudgetFriendly && (
            <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Budget
            </span>
          )}
        </div>

        {/* Wishlist button */}
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            triggerHaptic('heart');
            setPopHeart(false);
            requestAnimationFrame(() => setPopHeart(true));
            toggleWishlist(property._id);
          }}
          aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center shadow-sm transition-all active:scale-90 cursor-pointer ${
            saved
              ? 'bg-rose-500 text-white'
              : 'bg-white/90 text-slate-600 hover:bg-white hover:text-rose-500'
          } ${popHeart ? 'rn-heart-pop' : ''}`}
        >
          <Heart size={16} fill={saved ? 'currentColor' : 'none'} />
        </button>

        {/* Demo badge */}
        {property.isDemoData && (
          <span className="absolute bottom-2.5 left-3 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-900/70 text-slate-100 backdrop-blur-xs">
            Demo Listing
          </span>
        )}
      </div>

      {/* Body */}
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-xs font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded">
            {property.category}
          </span>
          <span className="text-[11px] font-medium text-slate-400">
            {property.propertyCode}
          </span>
        </div>

        <Link
          to={`/properties/${property._id}`}
          className="font-display font-bold text-[15px] text-[#0f2942] hover:text-teal-700 transition-colors line-clamp-1 mt-1"
        >
          {property.title}
        </Link>

        <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1 mb-3">
          <MapPin size={13} className="text-teal-600 shrink-0" />
          <span className="truncate">
            {property.locality}, {property.city}
          </span>
        </div>

        {/* Spec strip */}
        <div className="grid grid-cols-3 gap-2 py-2.5 px-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-600 mb-2.5">
          <div className="flex items-center gap-1 truncate">
            <BedDouble size={13} className="text-slate-400 shrink-0" />
            <span className="truncate font-medium">{property.bhk || 'N/A'}</span>
          </div>
          <div className="flex items-center gap-1 truncate">
            <Sofa size={13} className="text-slate-400 shrink-0" />
            <span className="truncate font-medium">
              {property.furnishing?.replace('-Furnished', '') || '—'}
            </span>
          </div>
          <div className="flex items-center gap-1 truncate">
            <Maximize2 size={13} className="text-slate-400 shrink-0" />
            <span className="truncate font-medium">
              {property.carpetArea} {property.areaUnit || 'sq.ft'}
            </span>
          </div>
        </div>

        {/* Family / Nearby Advantage Chips */}
        {topAdvantages.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {topAdvantages.map((item, idx) => (
              <AdvantageChip key={`${item.type}-${idx}`} item={item} />
            ))}
          </div>
        )}

        {/* Price + Action */}
        <div className="mt-auto flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div>
            <div className="font-display font-extrabold text-lg text-[#0f2942] tabular-nums leading-tight">
              {formatPriceLabel(property)}
            </div>
            {property.listingType === 'rent' && property.maintenanceCharges > 0 && (
              <div className="text-[11px] text-slate-400">
                +₹{property.maintenanceCharges.toLocaleString('en-IN')} maint.
              </div>
            )}
          </div>
          <Link
            to={`/properties/${property._id}`}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0f2942] text-white hover:bg-[#0d9488] transition-colors whitespace-nowrap"
          >
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
}
