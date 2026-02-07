import React, { useState } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { GraduationCap, BookOpen, Shield } from 'lucide-react';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const LoginPage = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState('student');
  const [formData, setFormData] = useState({
    email: '',
    mobile: '',
    password: '',
    class_id: '',
    subjects: []
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register';
      const payload = isLogin
        ? { email: formData.email, password: formData.password }
        : { ...formData, role };

      const response = await axios.post(`${API}${endpoint}`, payload);
      toast.success(isLogin ? 'Welcome back!' : 'Account created successfully!');
      onLogin(response.data.token, response.data.user);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const roleConfig = {
    student: {
      icon: GraduationCap,
      color: 'from-blue-500 to-purple-500',
      label: 'Student'
    },
    teacher: {
      icon: BookOpen,
      color: 'from-indigo-500 to-cyan-500',
      label: 'Teacher'
    },
    admin: {
      icon: Shield,
      color: 'from-slate-700 to-slate-500',
      label: 'Admin'
    }
  };

  return (
    <div className="min-h-screen flex">
      <motion.div
        initial={{ opacity: 0, x: -50 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6 }}
        className="hidden lg:flex lg:w-3/5 relative overflow-hidden"
      >
        <img
          src="https://images.pexels.com/photos/28428587/pexels-photo-28428587.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"
          alt="Modern education technology"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-blue-600/80 to-purple-600/80" />
        <div className="relative z-10 flex flex-col justify-center p-16 text-white">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-6xl font-bold mb-6"
            style={{ fontFamily: 'Outfit' }}
          >
            ScholarHub
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="text-xl text-white/90 leading-relaxed"
          >
            Empowering education through intelligent technology. Connect, learn, and grow together.
          </motion.p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: 50 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full lg:w-2/5 flex items-center justify-center p-8 bg-gradient-to-br from-slate-50 to-blue-50"
      >
        <div className="w-full max-w-md">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-heavy rounded-3xl p-8 shadow-2xl"
          >
            <h2 className="text-3xl font-bold mb-2" style={{ fontFamily: 'Outfit' }}>
              {isLogin ? 'Welcome Back' : 'Get Started'}
            </h2>
            <p className="text-muted-foreground mb-8">
              {isLogin ? 'Sign in to continue your journey' : 'Create your account'}
            </p>

            {!isLogin && (
              <Tabs value={role} onValueChange={setRole} className="mb-6">
                <TabsList className="grid w-full grid-cols-3 bg-white/50">
                  {Object.entries(roleConfig).map(([key, config]) => {
                    const Icon = config.icon;
                    return (
                      <TabsTrigger
                        key={key}
                        value={key}
                        className="data-[state=active]:bg-gradient-to-r data-[state=active]:text-white"
                        data-testid={`role-tab-${key}`}
                        style={{
                          backgroundImage: role === key ? `linear-gradient(to right, ${config.color.split(' ')[0].replace('from-', '')}, ${config.color.split(' ')[1].replace('to-', '')})` : 'none'
                        }}
                      >
                        <Icon className="w-4 h-4 mr-2" />
                        {config.label}
                      </TabsTrigger>
                    );
                  })}
                </TabsList>
              </Tabs>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@school.edu"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                  className="mt-1 bg-white/50"
                  data-testid="email-input"
                />
              </div>

              {!isLogin && (
                <div>
                  <Label htmlFor="mobile">Mobile</Label>
                  <Input
                    id="mobile"
                    type="tel"
                    placeholder="+1234567890"
                    value={formData.mobile}
                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                    required
                    className="mt-1 bg-white/50"
                    data-testid="mobile-input"
                  />
                </div>
              )}

              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  className="mt-1 bg-white/50"
                  data-testid="password-input"
                />
              </div>

              <Button
                type="submit"
                className={`w-full bg-gradient-to-r ${roleConfig[role].color} text-white hover:opacity-90 transition-all duration-300 shadow-lg hover:shadow-xl h-12 rounded-xl`}
                disabled={loading}
                data-testid="submit-button"
              >
                {loading ? 'Please wait...' : isLogin ? 'Sign In' : 'Create Account'}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <button
                onClick={() => setIsLogin(!isLogin)}
                className="text-sm text-blue-600 hover:text-blue-700 transition-colors"
                data-testid="toggle-auth-mode"
              >
                {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
              </button>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
};

export default LoginPage;
