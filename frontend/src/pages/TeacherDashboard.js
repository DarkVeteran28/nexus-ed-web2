import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { LogOut, GraduationCap, MessageSquare, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import ChatRoom from '@/components/ChatRoom';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const TeacherDashboard = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState('marks');
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [markForm, setMarkForm] = useState({
    student_id: '',
    subject: '',
    marks: '',
    max_marks: '',
    exam_type: '',
    date: new Date().toISOString().split('T')[0]
  });
  const [lessonPlanForm, setLessonPlanForm] = useState({
    subject: '',
    topic: '',
    grade: '',
    additional_context: ''
  });
  const [lessonPlan, setLessonPlan] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    if (selectedClass) {
      fetchStudents(selectedClass);
    }
  }, [selectedClass]);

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

  const fetchStudents = async (classId) => {
    const token = localStorage.getItem('token');
    try {
      const response = await axios.get(`${API}/marks/class/${classId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStudents(response.data);
    } catch (error) {
      console.error('Error fetching students:', error);
    }
  };

  const handleSubmitMark = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      await axios.post(`${API}/marks`, markForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Mark added successfully!');
      setMarkForm({
        student_id: '',
        subject: '',
        marks: '',
        max_marks: '',
        exam_type: '',
        date: new Date().toISOString().split('T')[0]
      });
      fetchStudents(selectedClass);
    } catch (error) {
      toast.error('Failed to add mark');
    }
  };

  const generateLessonPlan = async () => {
    setLoading(true);
    const token = localStorage.getItem('token');
    try {
      const response = await axios.post(`${API}/ai/lesson-plan`, lessonPlanForm, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setLessonPlan(response.data.lesson_plan);
      toast.success('Lesson plan generated!');
    } catch (error) {
      toast.error('Failed to generate lesson plan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-cyan-50 to-blue-50">
      <motion.header
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="glass-heavy border-b border-white/20 sticky top-0 z-50"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold" style={{ fontFamily: 'Outfit' }}>ScholarHub Teacher</h1>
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
            <TabsTrigger value="marks" className="rounded-xl" data-testid="tab-marks">
              <GraduationCap className="w-4 h-4 mr-2" />
              Marks
            </TabsTrigger>
            <TabsTrigger value="chat" className="rounded-xl" data-testid="tab-chat">
              <MessageSquare className="w-4 h-4 mr-2" />
              Chatrooms
            </TabsTrigger>
            <TabsTrigger value="lesson" className="rounded-xl" data-testid="tab-lesson">
              <Sparkles className="w-4 h-4 mr-2" />
              AI Lesson Plan
            </TabsTrigger>
          </TabsList>

          <TabsContent value="marks" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="glass p-6 rounded-2xl" data-testid="add-marks-form">
                <h3 className="text-xl font-bold mb-4" style={{ fontFamily: 'Outfit' }}>Add Student Marks</h3>
                <form onSubmit={handleSubmitMark} className="space-y-4">
                  <div>
                    <Label>Class</Label>
                    <Select value={selectedClass} onValueChange={setSelectedClass}>
                      <SelectTrigger className="mt-1 bg-white/50">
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

                  <div>
                    <Label>Student</Label>
                    <Select
                      value={markForm.student_id}
                      onValueChange={(val) => setMarkForm({ ...markForm, student_id: val })}
                    >
                      <SelectTrigger className="mt-1 bg-white/50" data-testid="student-select">
                        <SelectValue placeholder="Select student" />
                      </SelectTrigger>
                      <SelectContent>
                        {students.map((s) => (
                          <SelectItem key={s.student.id} value={s.student.id}>
                            {s.student.username} ({s.student.email})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Subject</Label>
                    <Input
                      placeholder="Mathematics"
                      value={markForm.subject}
                      onChange={(e) => setMarkForm({ ...markForm, subject: e.target.value })}
                      required
                      className="mt-1 bg-white/50"
                      data-testid="subject-input"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Marks Obtained</Label>
                      <Input
                        type="number"
                        placeholder="85"
                        value={markForm.marks}
                        onChange={(e) => setMarkForm({ ...markForm, marks: e.target.value })}
                        required
                        className="mt-1 bg-white/50"
                        data-testid="marks-input"
                      />
                    </div>
                    <div>
                      <Label>Max Marks</Label>
                      <Input
                        type="number"
                        placeholder="100"
                        value={markForm.max_marks}
                        onChange={(e) => setMarkForm({ ...markForm, max_marks: e.target.value })}
                        required
                        className="mt-1 bg-white/50"
                        data-testid="max-marks-input"
                      />
                    </div>
                  </div>

                  <div>
                    <Label>Exam Type</Label>
                    <Input
                      placeholder="Mid-term, Final, Quiz"
                      value={markForm.exam_type}
                      onChange={(e) => setMarkForm({ ...markForm, exam_type: e.target.value })}
                      required
                      className="mt-1 bg-white/50"
                      data-testid="exam-type-input"
                    />
                  </div>

                  <div>
                    <Label>Date</Label>
                    <Input
                      type="date"
                      value={markForm.date}
                      onChange={(e) => setMarkForm({ ...markForm, date: e.target.value })}
                      required
                      className="mt-1 bg-white/50"
                      data-testid="date-input"
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full bg-gradient-to-r from-indigo-500 to-cyan-500 text-white rounded-xl"
                    data-testid="submit-marks-button"
                  >
                    Add Marks
                  </Button>
                </form>
              </Card>

              <Card className="glass p-6 rounded-2xl" data-testid="students-list">
                <h3 className="text-xl font-bold mb-4" style={{ fontFamily: 'Outfit' }}>Students Overview</h3>
                <div className="space-y-3 max-h-[500px] overflow-y-auto scrollbar-hide">
                  {students.map((s) => (
                    <motion.div
                      key={s.student.id}
                      whileHover={{ scale: 1.02 }}
                      className="p-4 bg-white/60 rounded-xl"
                    >
                      <p className="font-semibold">{s.student.username}</p>
                      <p className="text-sm text-muted-foreground">{s.student.email}</p>
                      <p className="text-xs text-indigo-600 mt-2">
                        Total Assessments: {s.marks.length}
                      </p>
                    </motion.div>
                  ))}
                </div>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="chat">
            {classes.length > 0 ? (
              <div className="space-y-6">
                <div className="glass-heavy p-4 rounded-2xl">
                  <Label>Select Class</Label>
                  <Select value={selectedClass} onValueChange={setSelectedClass}>
                    <SelectTrigger className="mt-2 bg-white/50">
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
                <p className="text-muted-foreground">No classes available</p>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="lesson" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="glass p-6 rounded-2xl" data-testid="lesson-plan-form">
                <h3 className="text-xl font-bold mb-4" style={{ fontFamily: 'Outfit' }}>AI Lesson Plan Generator</h3>
                <div className="space-y-4">
                  <div>
                    <Label>Subject</Label>
                    <Input
                      placeholder="Mathematics"
                      value={lessonPlanForm.subject}
                      onChange={(e) => setLessonPlanForm({ ...lessonPlanForm, subject: e.target.value })}
                      className="mt-1 bg-white/50"
                      data-testid="lesson-subject-input"
                    />
                  </div>
                  <div>
                    <Label>Topic</Label>
                    <Input
                      placeholder="Quadratic Equations"
                      value={lessonPlanForm.topic}
                      onChange={(e) => setLessonPlanForm({ ...lessonPlanForm, topic: e.target.value })}
                      className="mt-1 bg-white/50"
                      data-testid="lesson-topic-input"
                    />
                  </div>
                  <div>
                    <Label>Grade</Label>
                    <Input
                      placeholder="Grade 10"
                      value={lessonPlanForm.grade}
                      onChange={(e) => setLessonPlanForm({ ...lessonPlanForm, grade: e.target.value })}
                      className="mt-1 bg-white/50"
                      data-testid="lesson-grade-input"
                    />
                  </div>
                  <div>
                    <Label>Additional Context (Optional)</Label>
                    <Textarea
                      placeholder="Any specific requirements or teaching methods..."
                      value={lessonPlanForm.additional_context}
                      onChange={(e) => setLessonPlanForm({ ...lessonPlanForm, additional_context: e.target.value })}
                      className="mt-1 bg-white/50"
                      rows={4}
                      data-testid="lesson-context-input"
                    />
                  </div>
                  <Button
                    onClick={generateLessonPlan}
                    disabled={loading || !lessonPlanForm.subject || !lessonPlanForm.topic || !lessonPlanForm.grade}
                    className="w-full bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl"
                    data-testid="generate-lesson-plan-button"
                  >
                    {loading ? 'Generating...' : 'Generate Lesson Plan'}
                  </Button>
                </div>
              </Card>

              <Card className="glass p-6 rounded-2xl" data-testid="lesson-plan-output">
                <h3 className="text-xl font-bold mb-4" style={{ fontFamily: 'Outfit' }}>Generated Lesson Plan</h3>
                {lessonPlan ? (
                  <div className="p-4 bg-white/60 rounded-xl whitespace-pre-wrap max-h-[500px] overflow-y-auto scrollbar-hide">
                    {lessonPlan}
                  </div>
                ) : (
                  <p className="text-muted-foreground">Fill in the form and click generate to create an AI-powered lesson plan</p>
                )}
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default TeacherDashboard;
