import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { LogOut, MessageSquare, PlusCircle, BarChart3 } from 'lucide-react';
import { toast } from 'sonner';
import ChatRoom from '@/components/ChatRoom';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const AdminDashboard = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState('chatrooms');
  const [classes, setClasses] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [newClass, setNewClass] = useState({ name: '', grade: '' });
  const [classAnalytics, setClassAnalytics] = useState([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    if (classes.length > 0) {
      fetchClassAnalytics();
    }
  }, [classes]);

  const fetchClasses = async () => {
    const token = localStorage.getItem('token');
    try {
      const response = await axios.get(`${API}/classes`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setClasses(response.data);
      if (response.data.length > 0) {
        setSelectedClass(response.data[0].id);
      }
    } catch (error) {
      console.error('Error fetching classes:', error);
    }
  };

  const fetchClassAnalytics = async () => {
    const token = localStorage.getItem('token');
    const analytics = [];

    for (const cls of classes) {
      try {
        const response = await axios.get(`${API}/marks/class/${cls.id}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const students = response.data;
        const totalMarks = students.reduce((acc, s) => {
          const studentAvg = s.marks.reduce((sum, m) => sum + (m.marks / m.max_marks) * 100, 0) / (s.marks.length || 1);
          return acc + studentAvg;
        }, 0);
        const classAvg = totalMarks / (students.length || 1);
        analytics.push({
          name: cls.name,
          average: Math.round(classAvg),
          students: students.length
        });
      } catch (error) {
        console.error(`Error fetching analytics for class ${cls.id}:`, error);
      }
    }

    setClassAnalytics(analytics);
  };

  const handleCreateClass = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      await axios.post(`${API}/classes`, newClass, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Class created successfully!');
      setNewClass({ name: '', grade: '' });
      setIsDialogOpen(false);
      fetchClasses();
    } catch (error) {
      toast.error('Failed to create class');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-gray-50 to-slate-100">
      <motion.header
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="glass-heavy border-b border-white/20 sticky top-0 z-50"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit' }}>ScholarHub Admin</h1>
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
            <TabsTrigger value="chatrooms" className="rounded-xl" data-testid="tab-chatrooms">
              <MessageSquare className="w-4 h-4 mr-2" />
              Chatrooms
            </TabsTrigger>
            <TabsTrigger value="analytics" className="rounded-xl" data-testid="tab-analytics">
              <BarChart3 className="w-4 h-4 mr-2" />
              Class Analytics
            </TabsTrigger>
          </TabsList>

          <TabsContent value="chatrooms" className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold" style={{ fontFamily: 'Outfit' }}>All Class Chatrooms</h2>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button
                    className="bg-gradient-to-r from-slate-700 to-slate-500 text-white rounded-xl"
                    data-testid="create-class-button"
                  >
                    <PlusCircle className="w-4 h-4 mr-2" />
                    Create Class
                  </Button>
                </DialogTrigger>
                <DialogContent className="glass-heavy">
                  <DialogHeader>
                    <DialogTitle style={{ fontFamily: 'Outfit' }}>Create New Class</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleCreateClass} className="space-y-4">
                    <div>
                      <Label>Class Name</Label>
                      <Input
                        placeholder="Section A"
                        value={newClass.name}
                        onChange={(e) => setNewClass({ ...newClass, name: e.target.value })}
                        required
                        className="mt-1 bg-white/50"
                        data-testid="class-name-input"
                      />
                    </div>
                    <div>
                      <Label>Grade</Label>
                      <Input
                        placeholder="Grade 10"
                        value={newClass.grade}
                        onChange={(e) => setNewClass({ ...newClass, grade: e.target.value })}
                        required
                        className="mt-1 bg-white/50"
                        data-testid="class-grade-input"
                      />
                    </div>
                    <Button
                      type="submit"
                      className="w-full bg-gradient-to-r from-slate-700 to-slate-500 text-white rounded-xl"
                      data-testid="submit-class-button"
                    >
                      Create Class
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            {classes.length > 0 ? (
              <div className="space-y-6">
                <div className="glass-heavy p-4 rounded-2xl">
                  <Label>Select Class</Label>
                  <Select value={selectedClass} onValueChange={setSelectedClass}>
                    <SelectTrigger className="mt-2 bg-white/50" data-testid="class-select">
                      <SelectValue placeholder="Select class" />
                    </SelectTrigger>
                    <SelectContent>
                      {classes.map((cls) => (
                        <SelectItem key={cls.id} value={cls.id}>
                          {cls.name} - {cls.grade}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {selectedClass && <ChatRoom classId={selectedClass} user={user} />}
              </div>
            ) : (
              <Card className="glass p-6 rounded-2xl text-center">
                <p className="text-muted-foreground">No classes created yet. Create your first class to get started!</p>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="analytics" className="space-y-6">
            <Card className="glass p-6 rounded-2xl" data-testid="class-analytics-chart">
              <h3 className="text-2xl font-bold mb-6" style={{ fontFamily: 'Outfit' }}>Class Performance Overview</h3>
              {classAnalytics.length > 0 ? (
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={classAnalytics}>
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="average" fill="#3B82F6" name="Average Score (%)" radius={[8, 8, 0, 0]} />
                    <Bar dataKey="students" fill="#14B8A6" name="Total Students" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-muted-foreground text-center">No analytics data available yet</p>
              )}
            </Card>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {classAnalytics.map((cls, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: idx * 0.1 }}
                >
                  <Card className="glass p-6 rounded-2xl">
                    <h4 className="text-lg font-bold mb-2" style={{ fontFamily: 'Outfit' }}>{cls.name}</h4>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Average Score</span>
                        <span className="text-2xl font-bold text-blue-600">{cls.average}%</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-muted-foreground">Total Students</span>
                        <span className="text-2xl font-bold text-teal-600">{cls.students}</span>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default AdminDashboard;
