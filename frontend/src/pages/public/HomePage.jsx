import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AutoComplete, Button, Select, Spin } from 'antd';
import {
  Search,
  ArrowRight,
  Building2,
  Home,
  Castle,
  GraduationCap,
  Briefcase,
  MapPin,
  Box,
  ShieldCheck,
  MessageSquare,
  Wallet,
  CalendarCheck,
  Star,
  Phone,
  Mail,
  Clock,
  Sparkles,
  Users,
  Layers,
  LandPlot,
} from 'lucide-react';
import { api } from '../../services/api';
import { PropertyCard } from '../../components/property/PropertyCard';
import { GeneralEnquiryForm } from '../../components/forms/GeneralEnquiryForm';

const CATEGORIES = [
  { name: 'Residential', label: 'Residential Properties', icon: <Home size={22} />, desc: 'Homes for every budget' },
  { name: 'Commercial', label: 'Commercial Properties', icon: <Briefcase size={22} />, desc: 'Shops & offices' },
  { name: 'Land & Plots', label: 'Land & Plots', icon: <LandPlot size={22} />, desc: 'Residential & corner plots' },
  { name: 'Apartment', label: 'Apartments', icon: <Building2 size={22} />, desc: 'Gated & urban flats' },
  { name: 'Independent House', label: 'Independent Houses', icon: <Layers size={22} />, desc: 'Private family homes' },
  { name: 'Villa', label: 'Villas', icon: <Castle size={22} />, desc: 'Spacious garden villas' },
  { name: 'Studio Apartment', label: 'Studio Apartments', icon: <Sparkles size={22} />, desc: 'Smart compact living' },
  { name: 'PG Accommodation', label: 'PG Accommodations', icon: <GraduationCap size={22} />, desc: 'Student & pro stays' },
];

const TESTIMONIALS = [
  {
    name: 'Priya Menon',
    role: 'Software Engineer • Bengaluru (Demo)',
    text: 'I found a clean 1BHK near BTM within my ₹10k budget in two days. No middlemen and I could message the owner directly on RentNest.',
  },
  {
    name: 'Rohan Deshmukh',
    role: 'MBA Student • Pune (Demo)',
    text: 'The 3D studio preview helped me check room layout before even visiting the PG near my campus. Super practical and honest interface.',
  },
  {
    name: 'Suresh Iyer',
    role: 'Family Tenant • Mysuru (Demo)',
    text: 'Most websites only push luxury flats. RentNest actually highlights comfortable middle-class family houses with clear deposit and maintenance details.',
  },
];

function SectionHeader({ eyebrow, title, subtitle, linkTo, linkLabel = 'View All' }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
      <div>
        {eyebrow && (
          <span className="inline-block text-xs font-bold uppercase tracking-wider text-teal-600 mb-1.5">
            {eyebrow}
          </span>
        )}
        <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0f2942] tracking-tight">
          {title}
        </h2>
        {subtitle && <p className="text-slate-500 text-sm sm:text-base mt-1 max-w-2xl">{subtitle}</p>}
      </div>
      {linkTo && (
        <Link
          to={linkTo}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0d9488] hover:text-[#0f766e] whitespace-nowrap"
        >
          {linkLabel} <ArrowRight size={15} />
        </Link>
      )}
    </div>
  );
}

function PropertyRow({ items, loading, emptyText }) {
  if (loading) {
    return (
      <div className="py-12 text-center">
        <Spin size="large" />
      </div>
    );
  }
  if (!items || items.length === 0) {
    return <p className="text-sm text-slate-400 py-8">{emptyText || 'No listings available yet.'}</p>;
  }
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {items.map((p) => (
        <PropertyCard key={p._id} property={p} />
      ))}
    </div>
  );
}

export function HomePage() {
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState('');
  const [category, setCategory] = useState('All');
  const [listingType, setListingType] = useState('rent');
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [meta, setMeta] = useState({ totalProperties: 32, totalCities: 11, model3DCount: 8, categoryCounts: {} });
  const [collections, setCollections] = useState({
    featured: [],
    affordable: [],
    popular: [],
    recent: [],
    family: [],
    student: [],
    commercial: [],
    premium: [],
    tour3d: [],
  });

  useEffect(() => {
    let active = true;
    async function loadHomeData() {
      try {
        const [metaRes, allRes] = await Promise.all([
          api.get('/properties/meta/stats'),
          api.get('/properties?limit=50&sort=newest'),
        ]);
        if (!active) return;
        setMeta(metaRes.data || {});
        const all = allRes.data?.properties || [];

        setCollections({
          featured: all.filter((p) => p.isFeatured).slice(0, 4),
          affordable: all.filter((p) => p.isBudgetFriendly).slice(0, 4),
          popular: all.filter((p) => p.isPopular).slice(0, 4),
          recent: all.slice(0, 4),
          family: all.filter((p) => p.isFamilyFriendly).slice(0, 4),
          student: all.filter((p) => p.isStudentFriendly).slice(0, 4),
          commercial: all.filter((p) => ['Commercial', 'Land & Plots'].includes(p.category)).slice(0, 4),
          premium: all.filter((p) => p.isPremium).slice(0, 4),
          tour3d: all.filter((p) => p.model3D?.available).slice(0, 4),
        });
      } catch {
        // keep empty gracefully
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  const handleSuggest = async (val) => {
    setSearchText(val);
    if (!val.trim()) {
      setSuggestions([]);
      return;
    }
    try {
      const { data } = await api.get(`/properties/suggestions?q=${encodeURIComponent(val)}`);
      const opts = [
        ...(data.cities || []).map((c) => ({ value: c, label: `City: ${c}` })),
        ...(data.localities || []).map((l) => ({ value: l.split(',')[0], label: `Locality: ${l}` })),
      ];
      setSuggestions(opts.slice(0, 6));
    } catch {
      setSuggestions([]);
    }
  };

  const handleSearch = (e) => {
    e?.preventDefault();
    const params = new URLSearchParams();
    if (searchText.trim()) params.set('keyword', searchText.trim());
    if (category && category !== 'All') params.set('category', category);
    if (listingType && listingType !== 'all') params.set('listingType', listingType);
    navigate(`/properties?${params.toString()}`);
  };

  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="relative min-h-[580px] sm:min-h-[630px] flex items-center overflow-hidden bg-[#0b1e33]">
        <img
          src="/images/hero-home.jpg"
          alt="Modern Indian home at golden hour"
          className="absolute inset-0 w-full h-full object-cover hero-zoom opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0b1e33]/92 via-[#0f2942]/75 to-[#0b1e33]/45" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 text-teal-100 text-xs font-semibold backdrop-blur-sm mb-5">
              <MapPin size={13} />
              Schools, Parks &amp; Offices Nearby • Every Home in 360° 3D
            </span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[56px] font-extrabold text-white leading-[1.1] tracking-tight">
              Find Your Perfect Place to Call Home.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed">
              Explore every home in interactive 360° 3D, check nearby schools, parks, hospitals, and
              IT offices, and connect directly with property owners across India.
            </p>
          </div>

          {/* Search Bar */}
          <form
            onSubmit={handleSearch}
            className="mt-8 bg-white rounded-2xl p-3 sm:p-4 shadow-2xl border border-slate-100 max-w-5xl"
          >
            <div className="flex flex-wrap gap-2 mb-3">
              {[
                { key: 'rent', label: 'For Rent' },
                { key: 'sale', label: 'For Sale' },
                { key: 'all', label: 'All Listings' },
              ].map((t) => (
                <button
                  type="button"
                  key={t.key}
                  onClick={() => setListingType(t.key)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    listingType === t.key
                      ? 'bg-[#0f2942] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-5">
                <AutoComplete
                  value={searchText}
                  options={suggestions}
                  onSearch={handleSuggest}
                  onSelect={(val) => setSearchText(val)}
                  className="w-full"
                  size="large"
                  placeholder="Search city, locality, or keyword (e.g., Bengaluru, Wakad)"
                />
              </div>

              <div className="md:col-span-4">
                <Select
                  value={category}
                  onChange={setCategory}
                  size="large"
                  className="w-full"
                  options={[
                    { label: 'All Categories', value: 'All' },
                    ...CATEGORIES.map((c) => ({ label: c.label, value: c.name })),
                  ]}
                />
              </div>

              <div className="md:col-span-3 flex gap-2">
                <Button
                  type="primary"
                  htmlType="submit"
                  size="large"
                  icon={<Search size={17} />}
                  className="w-full !bg-[#0d9488] hover:!bg-[#0f766e] !h-10 !font-semibold"
                >
                  Search
                </Button>
              </div>
            </div>
          </form>

          {/* Hero CTA & Metrics */}
          <div className="mt-7 flex flex-wrap items-center gap-6">
            <Link
              to="/properties"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-sm font-semibold backdrop-blur-xs transition-all"
            >
              Explore Properties <ArrowRight size={15} />
            </Link>
            <div className="flex flex-wrap items-center gap-6 text-white/90 text-sm">
              <div>
                <span className="font-display font-extrabold text-xl text-teal-300 tabular-nums">
                  {meta.totalProperties || 32}+
                </span>{' '}
                <span className="text-slate-300 text-xs">Demo Listings</span>
              </div>
              <div>
                <span className="font-display font-extrabold text-xl text-teal-300 tabular-nums">
                  {meta.totalCities || 11}
                </span>{' '}
                <span className="text-slate-300 text-xs">Indian Cities</span>
              </div>
              <div>
                <span className="font-display font-extrabold text-xl text-teal-300 tabular-nums">
                  {meta.model3DCount || 8}
                </span>{' '}
                <span className="text-slate-300 text-xs">3D Tours</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FEATURED PROPERTIES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <SectionHeader
          eyebrow="Handpicked"
          title="Featured Properties"
          subtitle="Standout demonstration listings across budgets, cities, and interactive 3D previews."
          linkTo="/properties?featured=true"
        />
        <PropertyRow items={collections.featured} loading={loading} />
      </section>

      {/* 3. PROPERTY CATEGORIES */}
      <section className="bg-white border-y border-slate-200/80 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Browse by Type"
            title="Property Categories"
            subtitle="Find residential homes, student stays, commercial spaces, and clear-title plots."
            linkTo="/properties"
          />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.name}
                to={`/properties?category=${encodeURIComponent(cat.name)}`}
                className="group p-5 rounded-2xl border border-slate-200 bg-slate-50/70 hover:bg-[#0f2942] hover:border-[#0f2942] transition-all duration-300"
              >
                <div className="w-11 h-11 rounded-xl bg-teal-50 text-[#0d9488] group-hover:bg-teal-500/20 group-hover:text-teal-300 flex items-center justify-center mb-3.5 transition-colors">
                  {cat.icon}
                </div>
                <div className="font-display font-bold text-sm sm:text-base text-[#0f2942] group-hover:text-white transition-colors">
                  {cat.label}
                </div>
                <div className="text-xs text-slate-500 group-hover:text-slate-300 mt-1 flex items-center justify-between">
                  <span>{cat.desc}</span>
                  {meta.categoryCounts?.[cat.name] ? (
                    <span className="font-semibold text-teal-600 group-hover:text-teal-300">
                      {meta.categoryCounts[cat.name]}
                    </span>
                  ) : null}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 4. AFFORDABLE HOMES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <SectionHeader
          eyebrow="Budget Inclusive"
          title="Affordable Homes"
          subtitle="Comfortable 1BHK and 2BHK homes crafted for middle-class families, students, and young earners."
          linkTo="/properties?budget=true"
        />
        <PropertyRow items={collections.affordable} loading={loading} />
      </section>

      {/* 5. EXPLORE PROPERTIES IN 3D BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b1e33] via-[#0f2942] to-[#0f766e] p-8 sm:p-12 text-white shadow-xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-teal-200 text-xs font-semibold">
                <Box size={14} /> Interactive GLB 3D Visualization
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight">
                Explore Properties in 3D Before You Visit
              </h2>
              <p className="text-slate-200 text-sm sm:text-base max-w-xl leading-relaxed">
                Rotate 360°, zoom smoothly, inspect exterior elevations and cutaway interiors using
                real optimized glTF/GLB 3D models powered by Three.js and React Three Fiber.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/properties?has3d=true"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0d9488] hover:bg-[#14b8a6] text-white font-semibold text-sm transition-colors"
                >
                  Browse 3D Listings <ArrowRight size={16} />
                </Link>
                {collections.tour3d[0] && (
                  <Link
                    to={`/properties/${collections.tour3d[0]._id}?view=3d`}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/12 hover:bg-white/20 border border-white/25 text-white font-semibold text-sm transition-colors"
                  >
                    Launch Sample 3D Tour
                  </Link>
                )}
              </div>
            </div>
            <div className="lg:col-span-5 grid grid-cols-2 gap-3">
              {collections.tour3d.slice(0, 2).map((p) => (
                <Link
                  key={p._id}
                  to={`/properties/${p._id}?view=3d`}
                  className="group rounded-2xl overflow-hidden bg-white/10 border border-white/15 hover:border-teal-300 transition-all"
                >
                  <div className="aspect-[4/3] overflow-hidden">
                    <img
                      src={p.images?.[0]?.url}
                      alt={p.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </div>
                  <div className="p-3">
                    <div className="text-[10px] font-bold text-teal-300 uppercase flex items-center gap-1">
                      <Box size={11} /> 3D Model Ready
                    </div>
                    <div className="text-xs font-semibold text-white truncate mt-0.5">{p.title}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6. POPULAR & RECENTLY ADDED */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <SectionHeader
          eyebrow="Trending"
          title="Popular Properties"
          subtitle="Most explored homes and apartments with transparent pricing."
          linkTo="/properties?popular=true"
        />
        <PropertyRow items={collections.popular} loading={loading} />
      </section>

      <section className="bg-white border-y border-slate-200/80 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Fresh Listings"
            title="Recently Added Properties"
            subtitle="Latest properties added to the RentNest marketplace."
            linkTo="/properties?sort=newest"
          />
          <PropertyRow items={collections.recent} loading={loading} />
        </div>
      </section>

      {/* 7. FAMILY-FRIENDLY & STUDENT ACCOMMODATION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <SectionHeader
          eyebrow="For Every Household"
          title="Family-Friendly Homes"
          subtitle="Safe neighborhoods near schools, parks, and daily essentials."
          linkTo="/properties?family=true"
        />
        <PropertyRow items={collections.family} loading={loading} />
      </section>

      <section className="bg-white border-y border-slate-200/80 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Students & Working Pros"
            title="Student Accommodation & Studios"
            subtitle="Furnished PG rooms, co-living spaces, and smart studios near colleges and tech hubs."
            linkTo="/properties?student=true"
          />
          <PropertyRow items={collections.student} loading={loading} />
        </div>
      </section>

      {/* 8. COMMERCIAL & PREMIUM */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <SectionHeader
          eyebrow="Business & Investment"
          title="Commercial Spaces & Plots"
          subtitle="Retail shops, plug-and-play offices, and clear-title residential or commercial plots."
          linkTo="/properties?commercial=true"
        />
        <PropertyRow items={collections.commercial} loading={loading} />
      </section>

      <section className="bg-slate-100/80 border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <SectionHeader
            eyebrow="Signature Living"
            title="Premium Properties"
            subtitle="Contemporary villas, penthouses, and lakefront residences."
            linkTo="/properties?premium=true"
          />
          <PropertyRow items={collections.premium} loading={loading} />
        </div>
      </section>

      {/* 9. WHY CHOOSE RENTNEST */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600">Why Choose Us</span>
          <h2 className="font-display text-3xl font-extrabold text-[#0f2942] mt-1">
            Why Choose RentNest?
          </h2>
          <p className="text-slate-500 text-sm sm:text-base mt-2">
            Built for real people — fair, transparent, and welcoming across every budget range.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { icon: <Wallet />, title: 'Every Budget Welcome', desc: 'Dedicated affordable 1BHK/2BHK homes, PGs, and family rentals alongside villas.' },
            { icon: <ShieldCheck />, title: 'Verified Owner Workflow', desc: 'Owners undergo admin verification before their listings appear publicly.' },
            { icon: <Box />, title: 'Real 3D House Tours', desc: 'Inspect GLB 3D architectural models in 360° before booking a site visit.' },
            { icon: <MessageSquare />, title: 'Direct Live Chat', desc: 'Real-time Socket.IO messaging between tenants and property owners with read receipts.' },
          ].map((f) => (
            <div key={f.title} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
              <div className="w-11 h-11 rounded-xl bg-teal-50 text-[#0d9488] flex items-center justify-center mb-4">
                {f.icon}
              </div>
              <h3 className="font-display font-bold text-[#0f2942] text-base mb-1.5">{f.title}</h3>
              <p className="text-sm text-slate-500 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 10. HOW RENTNEST WORKS */}
      <section className="bg-[#0f2942] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-teal-300">Simple Process</span>
            <h2 className="font-display text-3xl font-extrabold mt-1">How RentNest Works</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { step: '01', icon: <Search size={20} />, title: 'Search & Filter', desc: 'Filter by city, locality, budget, BHK, furnishing, category, or 3D tour availability.' },
              { step: '02', icon: <Box size={20} />, title: 'Inspect Photos & 3D', desc: 'Explore photo galleries and rotate interactive 3D models right from the browser.' },
              { step: '03', icon: <MessageSquare size={20} />, title: 'Chat or Enquire', desc: 'Send a rental enquiry or start a secure live chat directly with the property owner.' },
              { step: '04', icon: <CalendarCheck size={20} />, title: 'Book a Visit', desc: 'Schedule your preferred visit date, track approvals, and move in stress-free.' },
            ].map((s) => (
              <div key={s.step} className="bg-white/5 border border-white/10 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="font-display font-extrabold text-2xl text-teal-400">{s.step}</span>
                  <span className="text-slate-300">{s.icon}</span>
                </div>
                <h3 className="font-display font-bold text-lg mb-2">{s.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 11. CUSTOMER TESTIMONIALS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-teal-600">Community Voices</span>
          <h2 className="font-display text-3xl font-extrabold text-[#0f2942] mt-1">
            Customer Testimonials
          </h2>
          <p className="text-xs text-slate-400 mt-1">(Sample demonstration stories)</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TESTIMONIALS.map((t) => (
            <div key={t.name} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col">
              <div className="flex gap-1 text-amber-400 mb-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} size={15} fill="currentColor" />
                ))}
              </div>
              <p className="text-sm text-slate-600 leading-relaxed flex-1">&ldquo;{t.text}&rdquo;</p>
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-teal-50 text-[#0d9488] flex items-center justify-center font-bold">
                  <Users size={18} />
                </div>
                <div>
                  <div className="font-semibold text-sm text-[#0f2942]">{t.name}</div>
                  <div className="text-xs text-slate-400">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 12 & 13. GENERAL ENQUIRY SECTION & CONTACT INFORMATION */}
      <section id="general-enquiry" className="bg-slate-100 border-t border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-5">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-600">
                Get In Touch
              </span>
              <h2 className="font-display text-3xl font-extrabold text-[#0f2942]">
                General Enquiry
              </h2>
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                Have questions about a property or need more information? We&apos;re here to help!
                Whether you&apos;re looking to rent a home, list your property, or have a general
                enquiry, feel free to send us a message.
              </p>

              <div className="space-y-4 pt-3">
                {[
                  { icon: <MapPin size={18} />, label: 'Office Address (Demo)', value: '100 Feet Road, Indiranagar, Bengaluru 560038' },
                  { icon: <Phone size={18} />, label: 'Phone Support (Demo)', value: '+91 80 4123 5678' },
                  { icon: <Mail size={18} />, label: 'Email', value: 'support@rentnest.demo' },
                  { icon: <Clock size={18} />, label: 'Support Hours', value: 'Mon – Sat, 9:00 AM to 7:00 PM IST' },
                ].map((c) => (
                  <div key={c.label} className="flex items-start gap-3.5 bg-white p-4 rounded-xl border border-slate-200">
                    <div className="w-10 h-10 rounded-lg bg-teal-50 text-[#0d9488] flex items-center justify-center shrink-0">
                      {c.icon}
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-slate-400 uppercase">{c.label}</div>
                      <div className="text-sm font-semibold text-[#0f2942]">{c.value}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7">
              <GeneralEnquiryForm compact />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
