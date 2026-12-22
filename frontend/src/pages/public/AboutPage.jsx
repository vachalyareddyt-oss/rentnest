import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from 'antd';
import { ShieldCheck, HeartHandshake, Box, Users, Building2, ArrowRight } from 'lucide-react';

export function AboutPage() {
  return (
    <div>
      <section className="bg-[#0f2942] text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center max-w-3xl">
          <span className="text-xs font-bold uppercase tracking-wider text-teal-300">About RentNest</span>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold mt-2 leading-tight">
            Simplifying House Rental and Property Listings
          </h1>
          <p className="text-slate-300 mt-4 text-base sm:text-lg leading-relaxed">
            Find Your Perfect Place to Call Home. We built RentNest to serve everyday Indian
            families, students, working professionals, and property owners with honest, accessible,
            and modern real estate tools.
          </p>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-14">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <img
            src="/images/independent-ext-1.jpg"
            alt="Independent Indian family house"
            className="rounded-3xl shadow-md w-full object-cover aspect-[4/3]"
          />
          <div className="space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0f2942]">
              Designed for Every Budget — Not Just Luxury
            </h2>
            <p className="text-slate-600 leading-relaxed">
              Too many property portals focus exclusively on high-end projects. RentNest highlights
              practical 1BHKs, middle-class 2BHK family homes, safe student PGs, and studio flats
              alongside villas, commercial offices, shops, and plots.
            </p>
            <p className="text-slate-600 leading-relaxed">
              Every sample listing on this demonstration instance is transparently labelled as a{' '}
              <strong>Demo Listing</strong> so users always know what is sample content versus live
              owner-submitted properties.
            </p>
            <div className="pt-2">
              <Link to="/properties">
                <Button type="primary" size="large" icon={<ArrowRight size={16} />} iconPosition="end">
                  Explore Properties
                </Button>
              </Link>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { icon: <ShieldCheck />, title: 'Owner Verification', desc: 'Admins verify owner details before listings are published publicly.' },
            { icon: <Box />, title: 'Real 3D Tours', desc: 'Explore interactive GLB architectural models in 360° directly in your browser.' },
            { icon: <HeartHandshake />, title: 'Direct Connection', desc: 'Send enquiries, book property visits, and live-chat with owners directly.' },
            { icon: <Users />, title: '3 Dedicated Roles', desc: 'Separate secure dashboards for Tenants, Property Owners, and Administrators.' },
          ].map((item) => (
            <div key={item.title} className="bg-white rounded-2xl border border-slate-200 p-6">
              <div className="w-11 h-11 rounded-xl bg-teal-50 text-[#0d9488] flex items-center justify-center mb-4">
                {item.icon}
              </div>
              <h3 className="font-display font-bold text-[#0f2942] mb-1.5">{item.title}</h3>
              <p className="text-sm text-slate-500 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="bg-teal-50 border border-teal-200/70 rounded-3xl p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#0d9488] text-white flex items-center justify-center shrink-0">
              <Building2 size={24} />
            </div>
            <div>
              <h3 className="font-display text-xl font-bold text-[#0f2942]">
                Have a property to rent or sell?
              </h3>
              <p className="text-sm text-slate-600 mt-0.5">
                Register as a Property Owner, submit verification, and list your property with photos and optional 3D models.
              </p>
            </div>
          </div>
          <Link to="/register">
            <Button type="primary" size="large" className="!bg-[#0f2942]">
              List Your Property
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
