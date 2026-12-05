import React from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, LogIn } from 'lucide-react';

export const PublicNavbar: React.FC = () => {
  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200/80 shadow-xs">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        <div className="flex justify-between items-center h-16">
          {/* Logo & School Name */}
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-xs">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-slate-900 text-base leading-none block">ABC School</span>
              <span className="text-[11px] text-slate-500 font-medium">Excellence in Education</span>
            </div>
          </Link>

          {/* Contact & Single Login Button */}
          <div className="flex items-center gap-5">
            <button
              onClick={() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })}
              className="hidden sm:inline-block text-xs font-semibold text-slate-600 hover:text-indigo-600 transition-colors cursor-pointer"
            >
              Campus Contact
            </button>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-xs transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span>Login</span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
};

export default PublicNavbar;
