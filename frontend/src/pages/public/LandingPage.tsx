import React from 'react';
import { Link } from 'react-router-dom';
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
  CheckCircle2,
  ArrowRight,
  Microscope,
  Monitor,
  Library,
  Bus,
  Calendar,
  Phone,
  Sparkles,
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const scrollToAcademics = () => {
    const el = document.getElementById('academics');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-slate-50 text-slate-800">
      {/* 1. Navigation */}
      <PublicNavbar />

      <main className="flex-1 w-full">
        {/* 2. Full-Screen Hero Section */}
        <section
          id="hero"
          className="relative w-full min-h-[calc(100vh-4rem)] flex items-center bg-gradient-to-br from-indigo-950 via-indigo-900 to-indigo-800 text-white py-16 lg:py-20 overflow-hidden"
        >
          {/* Subtle decorative background glow */}
          <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-emerald-400/10 blur-3xl" />

          <div className="relative w-full max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Main Headline & CTAs */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <span className="inline-flex items-center gap-2 bg-indigo-800/80 text-indigo-100 text-xs font-semibold px-3.5 py-1.5 rounded-full border border-indigo-700/80">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                CBSE Affiliated Institution • Reg #130284
              </span>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
                Welcome to{' '}
                <span className="text-indigo-300">ABC School</span>
              </h1>

              <p className="text-base sm:text-lg text-indigo-100/90 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                Empowering students from Classes 6 to 10 through quality CBSE education,
                modern smart classrooms, dedicated mentorship, and all-round character building.
              </p>

              {/* CTA Buttons */}
              <div className="pt-2 flex flex-wrap justify-center lg:justify-start gap-4">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 bg-white text-indigo-900 hover:bg-indigo-50 text-sm font-bold px-6 py-3.5 rounded-xl shadow-lg transition-all"
                >
                  <span>Login to School Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={scrollToAcademics}
                  className="inline-flex items-center gap-2 bg-indigo-800/70 hover:bg-indigo-700/80 text-white border border-indigo-600/70 text-sm font-semibold px-6 py-3.5 rounded-xl transition-all cursor-pointer"
                >
                  <span>Explore Academics</span>
                </button>
              </div>

              {/* Hero Highlights */}
              <div className="pt-4 flex flex-wrap justify-center lg:justify-start gap-6 text-xs sm:text-sm text-indigo-200">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  100% Board Pass Rate
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  Smart Classrooms
                </span>
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  Certified Faculty
                </span>
              </div>
            </div>

            {/* Right Column: Campus Overview Card */}
            <div className="lg:col-span-5">
              <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-5">
                <div className="flex items-center justify-between border-b border-white/15 pb-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-indigo-200 font-semibold">
                      Academic Session 2026–27
                    </p>
                    <h2 className="text-xl font-bold text-white mt-1">
                      Unified Digital Campus
                    </h2>
                  </div>
                  <div className="w-11 h-11 rounded-xl bg-indigo-500/40 border border-indigo-400/40 flex items-center justify-center">
                    <GraduationCap className="w-6 h-6 text-white" />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5 text-sm">
                  <div className="flex items-start gap-3 bg-white/5 rounded-xl p-3.5 border border-white/10">
                    <Users className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-white">Student & Parent Portal</p>
                      <p className="text-xs text-indigo-200 mt-0.5">
                        Track daily attendance, timetables, exam results & fee status.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 bg-white/5 rounded-xl p-3.5 border border-white/10">
                    <Calendar className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-white">Faculty & Class Management</p>
                      <p className="text-xs text-indigo-200 mt-0.5">
                        Dedicated class teacher tools, schedules & notice updates.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 bg-white/5 rounded-xl p-3.5 border border-white/10">
                    <Phone className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-white">Admissions & Enquiries</p>
                      <p className="text-xs text-indigo-200 mt-0.5">
                        Call +91 98765 43210 • Mon–Sat, 8:30 AM – 4:00 PM
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Stats Strip */}
        <section className="w-full max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 -mt-10 relative z-10">
          <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-6 sm:p-8 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center">
            <div className="space-y-1.5">
              <GraduationCap className="w-6 h-6 mx-auto text-indigo-600" />
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">2,500+</div>
              <div className="text-xs sm:text-sm font-medium text-slate-500">Students Enrolled</div>
            </div>

            <div className="space-y-1.5">
              <Users className="w-6 h-6 mx-auto text-indigo-600" />
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">120+</div>
              <div className="text-xs sm:text-sm font-medium text-slate-500">Qualified Teachers</div>
            </div>

            <div className="space-y-1.5">
              <Award className="w-6 h-6 mx-auto text-indigo-600" />
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">100%</div>
              <div className="text-xs sm:text-sm font-medium text-slate-500">Board Results</div>
            </div>

            <div className="space-y-1.5">
              <Clock className="w-6 h-6 mx-auto text-indigo-600" />
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900">25+</div>
              <div className="text-xs sm:text-sm font-medium text-slate-500">Years of Legacy</div>
            </div>
          </div>
        </section>

        {/* 4. About / Core Values Section */}
        <section id="about" className="w-full max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-20">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Why Choose Us
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Our Core Values
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              Foundations of student excellence, discipline, and holistic growth
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-7 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-shadow space-y-3">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Academic Rigor</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Comprehensive CBSE curriculum with emphasis on conceptual clarity,
                regular assessments, and structured board exam preparation.
              </p>
            </div>

            <div className="bg-white p-7 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-shadow space-y-3">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Trophy className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Sports & Activities</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Expansive athletic facilities, indoor sports, physical fitness programs,
                arts, and student leadership clubs.
              </p>
            </div>

            <div className="bg-white p-7 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-shadow space-y-3">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Campus Safety</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                24/7 CCTV surveillance, verified support staff, hygienic campus
                environment, and GPS-enabled student transit tracking.
              </p>
            </div>
          </div>
        </section>

        {/* 5. Academics Section */}
        <section id="academics" className="w-full bg-white border-y border-slate-200/80 py-16 sm:py-20">
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 lg:px-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                  CBSE Curriculum
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                  Academics & Mentorship
                </h2>
                <p className="text-sm text-slate-500 mt-2 max-w-2xl">
                  Structured learning pathways for Classes 6 through 10 with dedicated class teachers
                  guiding every student&apos;s academic progress.
                </p>
              </div>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-700 shrink-0"
              >
                <span>Access Student & Faculty Portal</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  title: 'Middle School (6th – 8th)',
                  desc: 'Strong foundation in Mathematics, Science, Languages, and Social Studies with project-based learning.',
                },
                {
                  title: 'Secondary (9th – 10th)',
                  desc: 'Focused CBSE board preparation, lab practicals, periodic evaluations, and career guidance.',
                },
                {
                  title: 'Class Teacher Mentorship',
                  desc: 'Every section has a dedicated class teacher monitoring attendance, exams, and student welfare.',
                },
                {
                  title: 'Continuous Assessment',
                  desc: 'Transparent unit tests, term exams, and instant online performance tracking for students.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="bg-slate-50 p-6 rounded-2xl border border-slate-200/90 space-y-2.5"
                >
                  <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 6. Facilities Section */}
        <section id="facilities" className="w-full max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-20">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Campus Infrastructure
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              Modern Learning Facilities
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              Equipped spaces designed to inspire curiosity, creativity, and physical well-being
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
              <Monitor className="w-6 h-6 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-900">Smart Classrooms</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Interactive digital boards and audio-visual learning aids in every classroom.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
              <Microscope className="w-6 h-6 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-900">Science & Computer Labs</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Dedicated Physics, Chemistry, Biology, and high-speed Computer Science laboratories.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
              <Library className="w-6 h-6 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-900">Central Library</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Over 15,000 books, reference journals, periodicals, and quiet reading zones.
              </p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-3">
              <Bus className="w-6 h-6 text-indigo-600" />
              <h3 className="text-base font-bold text-slate-900">Safe School Transport</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                GPS-tracked buses covering major city routes with trained attendants on board.
              </p>
            </div>
          </div>
        </section>

        {/* 7. Bottom Call-to-Action Banner */}
        <section className="w-full max-w-7xl mx-auto px-4 sm:px-8 lg:px-12 pb-16">
          <div className="bg-indigo-900 rounded-2xl p-8 sm:p-10 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-lg">
            <div className="text-center md:text-left space-y-2">
              <h2 className="text-2xl font-bold">Ready to access your ABC School account?</h2>
              <p className="text-sm text-indigo-200">
                Sign in as an Administrator, Faculty Member, or Student to manage classes, schedules, and notices.
              </p>
            </div>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 bg-white text-indigo-900 hover:bg-indigo-50 font-bold text-sm px-6 py-3.5 rounded-xl shadow-md shrink-0 transition-colors"
            >
              <span>Go to Portal Login</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </main>

      {/* 8. Footer */}
      <PublicFooter />
    </div>
  );
};

export default LandingPage;
