import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AreaChart, Area, PieChart, Pie, Cell, ResponsiveContainer, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { Calendar, MessageSquare, TrendingUp, LogOut, BookOpen, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import ChatRoom from '@/components/ChatRoom';
import CalendarView from '@/components/CalendarView';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const StudentDashboard = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [homework, setHomework] = useState([]);
  const [marks, setMarks] = useState([]);
  const [aiAnalysis, setAiAnalysis] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    const token = localStorage.getItem('token');
    try {
      if (user.class_id) {
        const hwResponse = await axios.get(`${API}/homework/${user.class_id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setHomework(hwResponse.data.filter(hw => new Date(hw.due_date) >= new Date()).slice(0, 3));
      }

      const marksResponse = await axios.get(`${API}/marks/student/${user.id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMarks(marksResponse.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
  };

  const generateAIAnalysis = async () => {
    setLoading(true);
    const token = localStorage.getItem('token');
    try {
      const response = await axios.post(
        `${API}/ai/analyze-performance`,
        { student_id: user.id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAiAnalysis(response.data.analysis);
      toast.success('AI analysis generated!');
    } catch (error) {
      toast.error('Failed to generate analysis');
    } finally {
      setLoading(false);
    }
  };

  const chartData = marks.slice(0, 10).reverse().map((mark, idx) => ({
    name: mark.subject.substring(0, 3),
    score: (mark.marks / mark.max_marks) * 100
  }));

  const subjectPerformance = marks.reduce((acc, mark) => {
    if (!acc[mark.subject]) {
      acc[mark.subject] = { total: 0, count: 0 };
    }
    acc[mark.subject].total += (mark.marks / mark.max_marks) * 100;
    acc[mark.subject].count += 1;
    return acc;
  }, {});

  const pieData = Object.entries(subjectPerformance).map(([subject, data]) => ({
    name: subject,
    value: Math.round(data.total / data.count)
  }));

  const COLORS = ['#3B82F6', '#8B5CF6', '#14B8A6', '#F59E0B', '#EF4444'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-cyan-50">
      <motion.header
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="glass-heavy border-b border-white/20 sticky top-0 z-50"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit' }}>ScholarHub</h1>
            <p className="text-sm text-muted-foreground">Welcome, {user.username}</p>
          </div>
          <Button
            onClick={onLogout}
            variant="outline"
            className="rounded-full"
            data-testid="logout-button"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </motion.header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
          <TabsList className="glass-heavy p-2 rounded-2xl">
            <TabsTrigger value="overview" className="rounded-xl" data-testid="tab-overview">
              <TrendingUp className="w-4 h-4 mr-2" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="analytics" className="rounded-xl" data-testid="tab-analytics">
              <Sparkles className="w-4 h-4 mr-2" />
              My Analytics
            </TabsTrigger>
            <TabsTrigger value="chat" className="rounded-xl" data-testid="tab-chat">
              <MessageSquare className="w-4 h-4 mr-2" />
              Class Chat
            </TabsTrigger>
            <TabsTrigger value="calendar" className="rounded-xl" data-testid="tab-calendar">
              <Calendar className="w-4 h-4 mr-2" />
              Calendar
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid grid-cols-1 md:grid-cols-12 gap-6"
            >
              <Card className="col-span-12 md:col-span-8 glass p-6 rounded-2xl" data-testid="homework-section">
                <div className="flex items-center gap-3 mb-4">
                  <BookOpen className="w-6 h-6 text-blue-600" />
                  <h2 className="text-2xl font-bold" style={{ fontFamily: 'Outfit' }}>Today's Homework</h2>
                </div>
                {homework.length > 0 ? (
                  <div className="space-y-3">
                    {homework.map((hw) => (
                      <motion.div
                        key={hw.id}
                        whileHover={{ scale: 1.02, x: 4 }}
                        className="p-4 bg-white/60 rounded-xl border border-blue-100"
                      >
                        <h3 className="font-semibold text-lg">{hw.title}</h3>
                        <p className="text-sm text-muted-foreground mt-1">{hw.description}</p>
                        <p className="text-xs text-blue-600 mt-2">
                          Due: {new Date(hw.due_date).toLocaleDateString()}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <p className="text-muted-foreground">No pending homework</p>
                )}
              </Card>

              <Card className="col-span-12 md:col-span-4 glass p-6 rounded-2xl" data-testid="quick-stats">
                <h3 className="text-xl font-bold mb-4" style={{ fontFamily: 'Outfit' }}>Quick Stats</h3>
                <div className="space-y-4">
                  <div className="p-4 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl text-white">
                    <p className="text-sm opacity-90">Total Assessments</p>
                    <p className="text-3xl font-bold">{marks.length}</p>
                  </div>
                  <div className="p-4 bg-gradient-to-r from-cyan-500 to-teal-500 rounded-xl text-white">
                    <p className="text-sm opacity-90">Average Score</p>
                    <p className="text-3xl font-bold">
                      {marks.length > 0
                        ? Math.round(
                            marks.reduce((acc, m) => acc + (m.marks / m.max_marks) * 100, 0) / marks.length
                          )
                        : 0}%
                    </p>
                  </div>
                </div>
              </Card>
            </motion.div>
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-6"
            >
              <Card className="glass p-6 rounded-2xl" data-testid="performance-chart">
                <h3 className="text-xl font-bold mb-4" style={{ fontFamily: 'Outfit' }}>Performance Trend</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.8} />
                        <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.1} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Area type="monotone" dataKey="score" stroke="#3B82F6" fillOpacity={1} fill="url(#colorScore)" />
                  </AreaChart>
                </ResponsiveContainer>
              </Card>

              <Card className="glass p-6 rounded-2xl" data-testid="subject-distribution">
                <h3 className="text-xl font-bold mb-4" style={{ fontFamily: 'Outfit' }}>Subject Performance</h3>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={(entry) => `${entry.name}: ${entry.value}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </Card>
            </motion.div>

            <Card className="glass p-6 rounded-2xl" data-testid="ai-analysis-section">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <Sparkles className="w-6 h-6 text-purple-600" />
                  <h3 className="text-xl font-bold" style={{ fontFamily: 'Outfit' }}>AI Performance Analysis</h3>
                </div>
                <Button
                  onClick={generateAIAnalysis}
                  disabled={loading || marks.length === 0}
                  className="bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl"
                  data-testid="generate-ai-analysis-button"
                >
                  {loading ? 'Analyzing...' : 'Generate Analysis'}
                </Button>
              </div>
              {aiAnalysis ? (
                <div className="p-4 bg-white/60 rounded-xl whitespace-pre-wrap">
                  {aiAnalysis}
                </div>
              ) : (
                <p className="text-muted-foreground">Click the button to get AI-powered insights on your performance</p>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="chat">
            {user.class_id ? (
              <ChatRoom classId={user.class_id} user={user} />
            ) : (
              <Card className="glass p-6 rounded-2xl text-center">
                <p className="text-muted-foreground">You are not assigned to any class yet</p>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="calendar">
            <CalendarView />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default StudentDashboard;
