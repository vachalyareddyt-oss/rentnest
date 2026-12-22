import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, ShieldCheck } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export function Footer() {
  return (
    <footer className="bg-[#0b1e33] text-slate-300 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand */}
          <div className="space-y-4">
            <BrandLogo variant="dark" />
            <p className="text-sm text-slate-400 leading-relaxed">
              Find Your Perfect Place to Call Home. Simplifying house rental, property discovery,
              and direct owner-tenant connections across India.
            </p>
            <div className="inline-flex items-center gap-2 text-xs text-teal-300 bg-white/5 border border-white/10 rounded-full px-3 py-1.5">
              <ShieldCheck size={14} />
              Demo listings clearly labelled
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">
              Explore
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/" className="hover:text-teal-300 transition-colors">Home</Link></li>
              <li><Link to="/properties?listingType=rent" className="hover:text-teal-300 transition-colors">Homes for Rent</Link></li>
              <li><Link to="/properties?listingType=sale" className="hover:text-teal-300 transition-colors">Properties to Buy</Link></li>
              <li><Link to="/properties?budget=true" className="hover:text-teal-300 transition-colors">Affordable Homes</Link></li>
              <li><Link to="/properties?has3d=true" className="hover:text-teal-300 transition-colors">3D Virtual Tours</Link></li>
            </ul>
          </div>

          {/* Categories */}
          <div>
            <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">
              Categories
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/properties?category=Apartment" className="hover:text-teal-300 transition-colors">Apartments</Link></li>
              <li><Link to="/properties?category=Independent%20House" className="hover:text-teal-300 transition-colors">Independent Houses</Link></li>
              <li><Link to="/properties?category=Villa" className="hover:text-teal-300 transition-colors">Villas</Link></li>
              <li><Link to="/properties?category=PG%20Accommodation" className="hover:text-teal-300 transition-colors">PG &amp; Student Stays</Link></li>
              <li><Link to="/properties?category=Commercial" className="hover:text-teal-300 transition-colors">Commercial &amp; Plots</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">
              Contact Us
            </h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin size={16} className="text-teal-400 shrink-0 mt-0.5" />
                <span>RentNest HQ (Demo), Indiranagar 100ft Rd, Bengaluru, Karnataka 560038</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone size={16} className="text-teal-400 shrink-0" />
                <span>+91 80 4123 5678 (Demo)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail size={16} className="text-teal-400 shrink-0" />
                <span>support@rentnest.demo</span>
              </li>
            </ul>
            <div className="mt-4 flex gap-3 text-xs">
              <Link to="/about" className="text-teal-300 hover:underline">About Us</Link>
              <span className="text-slate-600">•</span>
              <Link to="/contact" className="text-teal-300 hover:underline">Send Enquiry</Link>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} RentNest — Simplifying House Rental and Property Listings.</p>
          <p>
            Note: Sample properties marked &ldquo;Demo Listing&rdquo; are demonstration records
            and do not represent genuine real-world offers.
          </p>
        </div>
      </div>
    </footer>
  );
}
