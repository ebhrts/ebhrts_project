import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, ArrowLeft, Lock, User, Mail, AlertCircle, Phone, Eye, EyeOff } from 'lucide-react';
import { loginUser } from '../../services/authService';

type Role = 'ADMIN' | 'TEACHER' | 'STUDENT';

const ROLE_CONFIG: Record<Role, { label: string; fieldLabel: string; placeholder: string; inputType: string }> = {
  ADMIN: {
    label: 'Admin',
    fieldLabel: 'Email',
    placeholder: 'Enter admin email',
    inputType: 'email',
  },
  TEACHER: {
    label: 'Faculty',
    fieldLabel: 'Employee ID',
    placeholder: 'Enter employee ID',
    inputType: 'text',
  },
  STUDENT: {
    label: 'Student',
    fieldLabel: 'Student ID',
    placeholder: 'Enter student ID',
    inputType: 'text',
  },
};

export const Login: React.FC = () => {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<Role>('ADMIN');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const currentRole = ROLE_CONFIG[role];

  const handleRoleChange = (selectedRole: Role) => {
    setRole(selectedRole);
    setUsername('');
    setPassword('');
    setShowPassword(false);
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const inputUser = username.trim();
    const inputPass = password;

    if (!inputUser || !inputPass) {
      setError(`Please enter both ${currentRole.fieldLabel.toLowerCase()} and password.`);
      return;
    }

    setLoading(true);

    try {
      const { ok, data } = await loginUser({
        username: inputUser,
        password: inputPass,
        role,
      });

      if (ok && data.success && data.token) {
        const userRole = (data.role || role).toUpperCase();
        const userSession = {
          username: data.username,
          role: `ROLE_${userRole}`,
          token: data.token,
        };
        localStorage.setItem('user', JSON.stringify(userSession));
        localStorage.setItem('token', data.token);
        localStorage.setItem('userRole', userRole);

        if (userRole === 'STUDENT') {
          navigate('/student');
        } else if (userRole === 'TEACHER') {
          navigate('/teacher');
        } else if (userRole === 'ADMIN') {
          navigate('/admin');
        } else {
          navigate('/');
        }
      } else {
        setError(data.message || `Invalid ${currentRole.fieldLabel.toLowerCase()} or password.`);
      }
    } catch {
      setError('Cannot connect to backend server on port 8080. Make sure Spring Boot is running in STS.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-indigo-950 flex flex-col justify-center py-12 px-4">
      {/* Back to Home Link */}
      <div className="max-w-md mx-auto w-full mb-4">
        <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-200 hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to ABC School</span>
        </Link>
      </div>

      {/* Main Card */}
      <div className="max-w-md mx-auto w-full bg-white p-6 sm:p-8 rounded-2xl shadow-xl border border-indigo-100">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 bg-indigo-600 rounded-xl mx-auto flex items-center justify-center text-white mb-2 shadow-sm">
            <GraduationCap className="w-6 h-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Portal Login</h2>
          <p className="text-xs text-slate-500 mt-1">Sign in with your ABC School credentials</p>
        </div>

        {/* Role Selector Tabs */}
        <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl mb-5 text-xs font-semibold">
          {(['ADMIN', 'TEACHER', 'STUDENT'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => handleRoleChange(r)}
              className={`py-2 rounded-lg text-center transition-all ${
                role === r ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {ROLE_CONFIG[r].label}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 text-rose-700 text-xs border border-rose-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">{currentRole.fieldLabel}</label>
            <div className="relative">
              {role === 'ADMIN' ? (
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              ) : (
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              )}
              <input
                type={currentRole.inputType}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={currentRole.placeholder}
                className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-9 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 focus:outline-none"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-xl text-sm shadow-sm transition-colors mt-2 disabled:opacity-50"
          >
            {loading ? 'Authenticating with Backend...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-slate-100 text-center text-xs text-slate-500 flex items-center justify-center gap-1.5">
          <Phone className="w-3.5 h-3.5 text-indigo-600" />
          <span>For any enquiries call: <strong className="text-slate-700">+91 98765 43210</strong></span>
        </div>
      </div>
    </div>
  );
};

export default Login;
