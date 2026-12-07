import React from 'react';
import { GraduationCap, MapPin, Phone, Mail } from 'lucide-react';

const CURRENT_YEAR = new Date().getFullYear();

export const PublicFooter: React.FC = () => {
  return (
    <footer id="contact" className="w-full mt-auto bg-slate-900 text-slate-300 py-10 border-t border-slate-800">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 lg:px-12">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-6 pb-8 border-b border-slate-800 text-center sm:text-left">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <span className="font-bold text-white text-base leading-none block">ABC School</span>
              <span className="text-xs text-slate-400 mt-1 block">CBSE Affiliated Institution #130284</span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center sm:justify-end gap-6 text-xs text-slate-400">
            <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-indigo-400" /> City Campus, Sector 4</span>
            <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-indigo-400" /> For any enquiries call: +91 98765 43210</span>
            <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-indigo-400" /> contact@abcschool.edu</span>
          </div>
        </div>

        <div className="pt-6 text-center text-xs text-slate-500">
          <p>© {CURRENT_YEAR} ABC School. All rights reserved. • Educational Management System</p>
        </div>
      </div>
    </footer>
  );
};

export default PublicFooter;
