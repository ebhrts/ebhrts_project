import React from 'react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import PublicFooter from '../../components/layout/PublicFooter';
import { 
  Users, 
  GraduationCap, 
  Award, 
  Clock, 
  BookOpen, 
  ShieldCheck, 
  Trophy,
  CheckCircle2
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col justify-between bg-slate-50 text-slate-800">
      {/* 1. Navigation */}
      <PublicNavbar />

      {/* Main Content Area (flex-1 ensures footer stays pinned at the bottom) */}
      <main className="flex-1 flex flex-col">
        {/* 2. Hero Section */}
        <section className="bg-indigo-900 text-white py-16 sm:py-20 px-4">
          <div className="max-w-4xl mx-auto text-center space-y-4">
            <span className="inline-block bg-indigo-800 text-indigo-200 text-xs font-medium px-3 py-1 rounded-full border border-indigo-700">
              CBSE Affiliated Institution • Reg #130284
            </span>

            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white">
              Welcome to ABC School
            </h1>

            <p className="text-sm sm:text-base text-indigo-100 max-w-xl mx-auto leading-relaxed">
              Empowering students through quality education, character building, and academic excellence.
            </p>

            <div className="pt-2 flex flex-wrap justify-center gap-6 text-xs text-indigo-200">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> 100% Board Pass Rate
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Smart Classrooms
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Certified Faculty
              </span>
            </div>
          </div>
        </section>

        {/* 3. Stats Strip */}
        <section className="max-w-4xl mx-auto px-4 -mt-8 w-full">
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
            <div className="space-y-1">
              <GraduationCap className="w-5 h-5 mx-auto text-indigo-600 mb-1" />
              <div className="text-2xl font-bold text-slate-900">2,500+</div>
              <div className="text-xs text-slate-500">Students</div>
            </div>

            <div className="space-y-1">
              <Users className="w-5 h-5 mx-auto text-indigo-600 mb-1" />
              <div className="text-2xl font-bold text-slate-900">120+</div>
              <div className="text-xs text-slate-500">Teachers</div>
            </div>

            <div className="space-y-1">
              <Award className="w-5 h-5 mx-auto text-indigo-600 mb-1" />
              <div className="text-2xl font-bold text-slate-900">100%</div>
              <div className="text-xs text-slate-500">Board Results</div>
            </div>

            <div className="space-y-1">
              <Clock className="w-5 h-5 mx-auto text-indigo-600 mb-1" />
              <div className="text-2xl font-bold text-slate-900">25+</div>
              <div className="text-xs text-slate-500">Years Legacy</div>
            </div>
          </div>
        </section>

        {/* 4. Three Core Value Cards */}
        <section className="max-w-4xl mx-auto px-4 py-16 flex-1 flex flex-col justify-center">
          <div className="text-center mb-8">
            <h2 className="text-xl font-bold text-slate-900">Our Core Values</h2>
            <p className="text-xs text-slate-500 mt-1">Foundations of student excellence</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white p-5 rounded-xl border border-slate-200 text-center space-y-2">
              <BookOpen className="w-6 h-6 mx-auto text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Academic Rigor</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Comprehensive CBSE curriculum with emphasis on conceptual clarity and exam preparation.
              </p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 text-center space-y-2">
              <Trophy className="w-6 h-6 mx-auto text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Sports & Activities</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Expansive athletic facilities, indoor sports, physical fitness, and student leadership clubs.
              </p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-slate-200 text-center space-y-2">
              <ShieldCheck className="w-6 h-6 mx-auto text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Campus Safety</h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                24/7 CCTV surveillance, verified support staff, clean campus, and GPS transit tracking.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* 5. Footer (Permanently pinned at bottom) */}
      <PublicFooter />
    </div>
  );
};

export default LandingPage;
