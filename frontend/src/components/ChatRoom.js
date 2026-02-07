import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Send } from 'lucide-react';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const ChatRoom = ({ classId, user }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [ws, setWs] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchMessages();
    connectWebSocket();

    return () => {
      if (ws) {
        ws.close();
      }
    };
  }, [classId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const connectWebSocket = () => {
    const wsUrl = BACKEND_URL.replace('https://', 'wss://').replace('http://', 'ws://');
    const socket = new WebSocket(`${wsUrl}/api/ws/chat/${classId}`);

    socket.onopen = () => {
      console.log('WebSocket connected');
    };

    socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      setMessages((prev) => [...prev, message]);
    };

    socket.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    socket.onclose = () => {
      console.log('WebSocket disconnected');
      setTimeout(connectWebSocket, 3000);
    };

    setWs(socket);
  };

  const fetchMessages = async () => {
    const token = localStorage.getItem('token');
    try {
      const response = await axios.get(`${API}/messages/${classId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMessages(response.data);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    const token = localStorage.getItem('token');
    try {
      await axios.post(
        `${API}/messages`,
        { class_id: classId, text: newMessage },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNewMessage('');
    } catch (error) {
      toast.error('Failed to send message');
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'student':
        return 'bg-blue-100 text-blue-900';
      case 'teacher':
        return 'bg-indigo-100 text-indigo-900';
      case 'admin':
        return 'bg-slate-100 text-slate-900';
      default:
        return 'bg-gray-100 text-gray-900';
    }
  };

  return (
    <Card className="glass rounded-2xl overflow-hidden" data-testid="chatroom">
      <div className="bg-gradient-to-r from-blue-500 to-purple-500 p-4">
        <h3 className="text-xl font-bold text-white" style={{ fontFamily: 'Outfit' }}>Class Chatroom</h3>
      </div>

      <div className="h-[500px] overflow-y-auto p-6 space-y-4 scrollbar-hide" data-testid="messages-container">
        <AnimatePresence>
          {messages.map((message) => (
            <motion.div
              key={message.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className={`flex ${message.user_id === user.id ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`chat-bubble ${message.user_id === user.id ? 'sent' : ''} max-w-[70%]`}
              >
                <div
                  className={`p-3 rounded-2xl ${
                    message.user_id === user.id
                      ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white'
                      : 'bg-white/80'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-semibold">{message.username}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full ${
                        message.user_id === user.id ? 'bg-white/20 text-white' : getRoleColor(message.role)
                      }`}
                    >
                      {message.role}
                    </span>
                  </div>
                  <p className="text-sm">{message.text}</p>
                  <p
                    className={`text-[10px] mt-1 ${
                      message.user_id === user.id ? 'text-white/70' : 'text-muted-foreground'
                    }`}
                  >
                    {new Date(message.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={sendMessage} className="p-4 border-t border-white/20">
        <div className="flex gap-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="bg-white/50"
            data-testid="message-input"
          />
          <Button
            type="submit"
            className="bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-xl"
            data-testid="send-message-button"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </form>
    </Card>
  );
};

export default ChatRoom;
