import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import { useAPI } from "@/context/APIContext";
import { useApiCall } from "@/hooks/useApiCall";
import { useOfflineDetection } from "@/hooks/useOfflineDetection";
import { useSecurityAPI } from "@/hooks/useSecurityAPI";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import Header from "@/components/Header";
import Sidebar from "@/components/Sidebar";
import UploadCard from "@/components/UploadCard";
import ChatInterface from "@/components/ChatInterface";
import ParentAnalytics from "@/components/ParentAnalytics";
import PracticeSession from "@/components/PracticeSession";
import ProfileModal from "@/components/ProfileModal";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

const MainApp = () => {
  const [activeTab, setActiveTab] = useState("upload");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [questionInput, setQuestionInput] = useState("");
  const [activeChatId, setActiveChatId] = useState<string | null>("demo-chat");
  const [chatMessages, setChatMessages] = useState<Record<string, Message[]>>({
    "demo-chat": []
  });
  const [history, setHistory] = useState([]);
  const [practiceSession, setPracticeSession] = useState<any>(null);
  const [extractedQuestion, setExtractedQuestion] = useState("");
  const [aiResponse, setAiResponse] = useState("");
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [selectedGrade, setSelectedGrade] = useState(5);
  const [viewingHistory, setViewingHistory] = useState(null);
  
  // Security states
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [qrCode, setQrCode] = useState<string>("");
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [privacySettings, setPrivacySettings] = useState({
    dataCollection: true,
    analytics: true,
    emailNotifications: true,
    profileVisibility: false,
    conversationHistory: true
  });
  const [sessions, setSessions] = useState<any[]>([]);

  const { user, logout, setUser, refreshUser } = useAuth();
  const { backendStatus, API_BASE_URL } = useAPI();
  const { toast } = useToast();
  const isOnline = useOfflineDetection();
  const securityAPI = useSecurityAPI();

  const historyApi = useApiCall();

  // Load security data on component mount
  useEffect(() => {
    if (!user) return;
    
    const loadSecurityData = async () => {
      try {
        // Check 2FA status (from user data)
        setTwoFactorEnabled(user.twoFactorEnabled || false);
        
        // Set default privacy settings
        setPrivacySettings({
          dataCollection: true,
          analytics: true,
          emailNotifications: true,
          profileVisibility: false,
          conversationHistory: true
        });
        
        // Set empty sessions for now
        setSessions([]);
      } catch (error) {
        console.error('Failed to load security data:', error);
      }
    };
    
    loadSecurityData();
  }, [user]);

  // Load history and restore chat messages
  useEffect(() => {
    if (!user) return;
    
    const loadHistory = async () => {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/history`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      
      if (!res.ok) throw new Error(`Failed to load history: ${res.status}`);
      
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'Failed to load history');
      
      return data.history || [];
    };
    
    historyApi.execute(loadHistory, {
      retries: true,
      onSuccess: (data) => {
        const formattedHistory = data.map((item: any) => ({
          id: item._id,
          title: item.question && item.question.includes('Practice Session') 
            ? item.question.replace(' - Score:', ' -') 
            : (item.question || 'Untitled'),
          timestamp: new Date(item.timestamp),
          type: item.question && item.question.includes('Practice Session') ? 'practice' : 'chat',
          question: item.question,
          response: item.response,
          score: item.is_correct ? 'Correct' : 'Incorrect'
        }));
        setHistory(formattedHistory);
        
        // Load saved chats from localStorage
        const savedChats = localStorage.getItem('chatMessages');
        if (savedChats) {
          try {
            const parsed = JSON.parse(savedChats);
            setChatMessages(parsed);
          } catch (e) {
            console.error('Failed to parse saved chats:', e);
          }
        }
      },
      onError: (error) => {
        toast({
          title: 'Failed to load history',
          description: error.message,
          variant: 'destructive'
        });
      }
    });
  }, [user, API_BASE_URL]);

  const getGradeAppropriateQuestions = (subject?: string, grade: number = 5) => {
    const questionBank = {
      "Mathematics": {
        1: ["Count from 1 to 10", "What is 2 + 3?", "Which is bigger: 5 or 3?"],
        2: ["What is 15 + 7?", "Count by 2s: 2, 4, 6, ?", "What is 20 - 8?"],
        3: ["What is 6 × 4?", "What is 24 ÷ 3?", "Round 47 to the nearest 10"],
        4: ["What is 3/4 + 1/4?", "Find the area of a rectangle 5cm × 3cm", "What is 125 × 8?"],
        5: ["Convert 0.75 to a fraction", "What is 15% of 200?", "Find the perimeter of a square with side 12cm"],
        6: ["Solve: 2x + 5 = 15", "What is the LCM of 12 and 18?", "Calculate the area of a triangle with base 8cm and height 6cm"],
        7: ["Simplify: 3(x + 4) - 2x", "What is the probability of rolling a 6 on a dice?", "Find the volume of a cube with side 5cm"],
        8: ["Solve: x² - 5x + 6 = 0", "What is sin(30°)?", "Find the gradient of the line y = 3x + 2"],
        9: ["Differentiate: f(x) = x³ + 2x² - 5x + 1", "Solve simultaneous equations: 2x + y = 7, x - y = 2", "Find the surface area of a cylinder with radius 3cm and height 10cm"]
      },
      "Science": {
        1: ["Name 3 parts of your body", "What do plants need to grow?", "Is the sun hot or cold?"],
        2: ["What are the 5 senses?", "Name 3 animals that live in water", "What happens when ice melts?"],
        3: ["What is photosynthesis?", "Name the 3 states of matter", "Why do we need to breathe?"],
        4: ["What is the water cycle?", "Name 3 types of rocks", "What causes day and night?"],
        5: ["Explain how plants make food", "What is gravity?", "Name the planets in our solar system"],
        6: ["What is an ecosystem?", "Explain the process of digestion", "What causes earthquakes?"],
        7: ["What is photosynthesis and why is it important?", "Explain the structure of an atom", "What are renewable energy sources?"],
        8: ["Describe the process of mitosis", "What is Newton's second law of motion?", "Explain how vaccines work"],
        9: ["What is DNA and how does it work?", "Explain the greenhouse effect", "Describe the process of evolution"]
      },
      "English": {
        1: ["What is your name?", "Name 3 colors", "What sound does a cow make?"],
        2: ["Write a sentence about your family", "What is the opposite of 'big'?", "Name 3 things you can eat"],
        3: ["What is a noun? Give an example", "Write the past tense of 'run'", "What is the plural of 'child'?"],
        4: ["What is an adjective? Give 3 examples", "Write a paragraph about your school", "What is the difference between 'their' and 'there'?"],
        5: ["What is a metaphor? Give an example", "Write a story with a beginning, middle, and end", "Identify the verb in: 'The dog barked loudly'"],
        6: ["What is alliteration? Create an example", "Write a persuasive paragraph about recycling", "What is the difference between active and passive voice?"],
        7: ["Analyze the theme in a story you've read", "Write a formal letter to your principal", "What is personification? Give examples"],
        8: ["Compare and contrast two characters from literature", "Write a critical essay about a poem", "What is irony? Identify different types"],
        9: ["Analyze the use of symbolism in literature", "Write a research essay with proper citations", "Discuss the impact of social media on communication"]
      },
      "Kiswahili": {
        1: ["Sema jina lako", "Hesabu kutoka 1 hadi 5", "Ni rangi gani hii?"],
        2: ["Andika sentensi kuhusu familia yako", "Ni nini kinyume cha 'kubwa'?", "Taja vitu 3 vya kulala"],
        3: ["Ni nini nomino? Toa mfano", "Andika wakati uliopita wa 'kukimbia'", "Ni nini wingi wa 'mtoto'?"],
        4: ["Ni nini kivumishi? Toa mifano 3", "Andika aya kuhusu shule yako", "Ni tofauti gani kati ya 'wao' na 'hao'?"],
        5: ["Ni nini tamathali za semi? Toa mfano", "Andika hadithi fupi", "Tambua kitenzi katika: 'Mbwa alilala'"],
        6: ["Eleza umuhimu wa lugha ya Kiswahili", "Andika barua rasmi", "Ni nini tashbihi na tamathali?"],
        7: ["Changanua dhamira katika hadithi", "Andika insha ya hoja", "Eleza aina za vihusishi"],
        8: ["Linganisha wahusika wawili", "Andika uchambuzi wa shairi", "Eleza matumizi ya lugha ya picha"],
        9: ["Changanua mtindo wa mwandishi", "Andika tasnifu", "Jadili mchango wa fasihi ya Kiswahili"]
      }
    };
    
    const subjectQuestions = questionBank[subject as keyof typeof questionBank];
    if (subjectQuestions && subjectQuestions[grade as keyof typeof subjectQuestions]) {
      return subjectQuestions[grade as keyof typeof subjectQuestions];
    }
    
    return questionBank.Mathematics[5];
  };

  const handleUploadAndExtract = async () => {
    if (!uploadedFile) return;
    setUploadError(null);
    setIsLoading(true);
    try {
      const token = localStorage.getItem('token');
      const form = new FormData();
      form.append('file', uploadedFile as File);

      const res = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: form
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const message = err.error || err.message || `Server returned ${res.status}`;
        setUploadError(message);
        toast({ title: 'Upload failed', description: message, variant: 'destructive' });
        setIsLoading(false);
        return;
      }

      const data = await res.json();
      if (!data.success) {
        setUploadError(data.error || 'Failed to extract text');
        toast({ title: 'Extraction failed', description: data.error || 'Failed to extract text', variant: 'destructive' });
        setIsLoading(false);
        return;
      }

      setExtractedQuestion(data.extracted_text || data.question || '');
      setAiResponse(data.ai_response || '');
      setUploadedFile(null);
      setUploadError(null);
      setActiveTab('chat');
      
      // Refresh user XP after file upload (awards 15 XP)
      await refreshUser();
    } catch (err: any) {
      console.error('Upload error', err);
      const message = err?.message || 'Network or server error during upload';
      setUploadError(message);
      toast({ title: 'Upload error', description: message, variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewMessage = async (message: Message) => {
    const currentChat = activeChatId || "demo-chat";
    setChatMessages(prev => ({
      ...prev,
      [currentChat]: [...(prev[currentChat] || []), message]
    }));

    setIsLoading(true);
    try {
      // Build conversation history including AI responses
      const conversationHistory = (chatMessages[currentChat] || []).slice(-6).map(m => 
        `${m.role === 'user' ? 'Question' : 'Previous Answer'}: ${m.content}`
      ).join('\n\n');

      const res = await fetch(`${API_BASE_URL}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: message.content,
          context: conversationHistory,
          user_email: user?.email || "",
          chat_id: currentChat
        })
      });

      if (!res.ok) {
        throw new Error(`Server returned ${res.status}`);
      }

      const data = await res.json();
      const aiMessage: Message = {
        role: 'assistant',
        content: data?.answer || 'No answer returned from server.',
        timestamp: new Date()
      };

      const updatedMessages = {
        ...chatMessages,
        [currentChat]: [...(chatMessages[currentChat] || []), message, aiMessage]
      };
      setChatMessages(updatedMessages);
      localStorage.setItem('chatMessages', JSON.stringify(updatedMessages));
      
      if (data.xp_awarded) {
        await refreshUser();
      }
    } catch (err) {
      const aiMessage: Message = {
        role: 'assistant',
        content: 'Failed to reach backend — check server and console.',
        timestamp: new Date()
      };
      setChatMessages(prev => ({
        ...prev,
        [currentChat]: [...(prev[currentChat] || []), aiMessage]
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleNewChat = () => {
    const newChatId = `chat-${Date.now()}`;
    setActiveChatId(newChatId);
    setChatMessages(prev => ({ ...prev, [newChatId]: [] }));
    setActiveTab("chat");
    setHistory(prev => [{
      id: newChatId,
      title: "New Chat",
      timestamp: new Date(),
      type: "chat"
    }, ...prev]);
  };

  const handleSelectHistory = (item: any) => {
    if (item.type === "practice") {
      setActiveTab("practice");
      setPracticeSession(null);
      setViewingHistory(item);
    } else {
      setActiveChatId(item.id);
      setActiveTab("chat");
      // Load the specific chat with both question and answer
      if (!chatMessages[item.id]) {
        const messages = [];
        if (item.question) {
          messages.push({
            role: 'user',
            content: item.question,
            timestamp: new Date(item.timestamp)
          });
        }
        if (item.response && item.response !== '[No stored AI response]') {
          messages.push({
            role: 'assistant',
            content: item.response,
            timestamp: new Date(item.timestamp)
          });
        }
        setChatMessages(prev => ({
          ...prev,
          [item.id]: messages
        }));
      }
    }
  };

  const handleDeleteHistory = async (id: string, type: string) => {
    try {
      const token = localStorage.getItem('token');
      await fetch(`${API_BASE_URL}/history/${id}`, {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
    } catch (error) {
      console.error('Failed to delete from database:', error);
    }
    
    setHistory(prev => prev.filter(item => item.id !== id));
    
    if (type === "chat") {
      setChatMessages(prev => {
        const updated = { ...prev };
        delete updated[id];
        localStorage.setItem('chatMessages', JSON.stringify(updated));
        return updated;
      });
      
      if (activeChatId === id) {
        setActiveChatId(null);
      }
    } else if (type === "practice" && practiceSession?.id === id) {
      setPracticeSession(null);
    }
  };

  const handleStartPractice = async (subject?: string, generateFromChat?: boolean, grade?: number) => {
    setIsLoading(true);
    try {
      let questions = [];
      let topic = subject || "General";
      
      // Always try AI generation first
      const context = generateFromChat && activeChatId && chatMessages[activeChatId]?.length > 0
        ? chatMessages[activeChatId].slice(-4).map(m => m.content).join(' ')
        : '';
      
      const res = await fetch(`${API_BASE_URL}/practice/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          context: context,
          subject: subject,
          grade: grade || selectedGrade,
          count: 5
        })
      });
      
      if (res.ok) {
        const data = await res.json();
        questions = data.questions || [];
        topic = data.topic || subject || "General";
      }
      
      // Fallback questions if API fails or no chat context
      if (questions.length === 0) {
        if (subject && subject.toLowerCase().includes('heart')) {
          questions = [
            "What are the four chambers of the heart?",
            "Explain how blood flows through the heart",
            "What is the function of heart valves?",
            "Describe the difference between arteries and veins",
            "What causes a heartbeat?",
            "How does the heart pump blood to the lungs?",
            "What is blood pressure and how is it measured?",
            "Name the main blood vessels connected to the heart",
            "What happens during a heart attack?",
            "How does exercise affect your heart rate?"
          ];
          topic = "Heart Science";
        } else if (subject && (subject.toLowerCase().includes('science') || subject.toLowerCase().includes('biology'))) {
          questions = [
            "What is the chemical formula for water?",
            "Explain Newton's first law of motion",
            "What is photosynthesis?",
            "Name the three states of matter",
            "What is the speed of light?"
          ];
          topic = "Science";
        } else {
          const gradeAdjustedQuestions = getGradeAppropriateQuestions(subject, grade || selectedGrade);
          questions = gradeAdjustedQuestions;
        }
      }
      
      const sessionId = `practice-${Date.now()}`;
      const newSession = {
        topic,
        questions,
        currentQuestion: 1,
        score: 0,
        corrections: [],
        fromChat: generateFromChat,
        id: sessionId
      };
      
      setPracticeSession(newSession);
      
      // Add to history
      const historyItem = {
        id: sessionId,
        title: `${topic} Practice`,
        timestamp: new Date(),
        type: "practice",
        question: `Grade ${grade || selectedGrade} ${topic} Practice Session`
      };
      setHistory(prev => [historyItem, ...prev]);
      
      setActiveTab("practice");
    } catch (error) {
      console.error('Failed to start practice:', error);
      // Fallback to default math questions
      const sessionId = `practice-${Date.now()}`;
      const newSession = {
        topic: subject || "Mathematics",
        questions: [
          "Solve: 2x + 5 = 15",
          "What is 15% of 200?",
          "Calculate the area of a circle with radius 5cm"
        ],
        currentQuestion: 1,
        score: 0,
        corrections: [],
        id: sessionId
      };
      
      setPracticeSession(newSession);
      
      // Add to history
      const historyItem = {
        id: sessionId,
        title: `${subject || "Mathematics"} Practice`,
        timestamp: new Date(),
        type: "practice",
        question: `Grade ${grade || selectedGrade} ${subject || "Mathematics"} Practice Session`
      };
      setHistory(prev => [historyItem, ...prev]);
      
      setActiveTab("practice");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnswerSubmit = async (answer: string, questionIndex: number) => {
    setIsLoading(true);
    try {
      const question = practiceSession?.questions[questionIndex];
      const res = await fetch(`${API_BASE_URL}/practice/check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          answer,
          subject: practiceSession?.topic
        })
      });
      
      let correct = false;
      let feedback = "Unable to check answer";
      
      if (res.ok) {
        const data = await res.json();
        correct = data.correct;
        feedback = data.feedback;
      } else {
        // Fallback random check for demo
        correct = Math.random() > 0.4;
        feedback = correct ? "Great job! That's correct." : "Not quite. Let's review this concept together.";
      }
      
      const updatedSession = {
        ...practiceSession,
        currentQuestion: practiceSession.currentQuestion + 1,
        score: correct ? practiceSession.score + 1 : practiceSession.score,
        corrections: [...practiceSession.corrections, {
          question,
          answer,
          correct,
          feedback
        }]
      };
      
      setPracticeSession(updatedSession);
      
      // Save to database and localStorage when session is complete
      if (updatedSession.currentQuestion > updatedSession.questions.length) {
        try {
          const token = localStorage.getItem('token');
          const sessionData = {
            questions: updatedSession.questions,
            corrections: updatedSession.corrections,
            score: updatedSession.score,
            topic: updatedSession.topic
          };
          console.log('💾 Saving practice session:', sessionData);
          
          // Save to database with full session data
          await fetch(`${API_BASE_URL}/ask`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
              question: `${updatedSession.topic} Practice Session - Score: ${updatedSession.score}/${updatedSession.questions.length}`,
              context: JSON.stringify(sessionData),
              user_email: user?.email || '',
              type: 'practice'
            })
          });
          
          // Trigger real-time analytics update
          window.dispatchEvent(new CustomEvent('practiceCompleted'));
          
          // Reload history to show the saved session
          const historyRes = await fetch(`${API_BASE_URL}/history`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {}
          });
          if (historyRes.ok) {
            const historyData = await historyRes.json();
            if (historyData.success) {
              const formattedHistory = historyData.history.map((item: any) => ({
                id: item._id,
                title: item.question && item.question.includes('Practice Session') 
                  ? item.question.replace(' - Score:', ' -') 
                  : (item.question || 'Untitled'),
                timestamp: new Date(item.timestamp),
                type: item.question && item.question.includes('Practice Session') ? 'practice' : 'chat',
                question: item.question,
                response: item.response,
                score: item.is_correct ? 'Correct' : 'Incorrect'
              }));
              setHistory(formattedHistory);
            }
          }
        } catch (error) {
          console.error('Failed to save practice session:', error);
        }
      }
      
    } catch (error) {
      console.error('Failed to check answer:', error);
      // Fallback
      const correct = Math.random() > 0.4;
      setPracticeSession((prev: any) => ({
        ...prev,
        currentQuestion: prev.currentQuestion + 1,
        score: correct ? prev.score + 1 : prev.score,
        corrections: [...prev.corrections, {
          question: practiceSession?.questions[questionIndex],
          answer,
          correct,
          feedback: correct ? "Great job!" : "Let's review this together."
        }]
      }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateProfile = async (fullName: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/auth/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ fullName })
      });
      
      if (res.ok) {
        const data = await res.json();
        if (data.success && user) {
          const updatedUser = { ...user, fullName };
          setUser(updatedUser);
          localStorage.setItem('user', JSON.stringify(updatedUser));
        }
      } else {
        const error = await res.json();
        throw new Error(error.error || 'Failed to update profile');
      }
    } catch (error) {
      console.error('Profile update error:', error);
      throw error;
    }
  };

  const handleChangePassword = async (current: string, newPass: string) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/auth/change-password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ 
          currentPassword: current, 
          newPassword: newPass 
        })
      });
      
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || 'Failed to change password');
      }
    } catch (error) {
      console.error('Password change error:', error);
      throw error;
    }
  };

  // Simplified profile modal handler
  const handleShowProfileModal = () => {
    setShowProfileModal(true);
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background">
        <Header
          user={user}
          backendStatus={backendStatus}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          onShowProfileModal={handleShowProfileModal}
          onLogout={logout}
        />

        <div className="flex">
          <Sidebar
            isOpen={isSidebarOpen}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onClose={() => setIsSidebarOpen(false)}
            history={history}
            onSelectHistory={handleSelectHistory}
            onDeleteHistory={handleDeleteHistory}
            onNewChat={handleNewChat}
            activeChatId={activeChatId}
          />

          <main className="flex-1 p-3 sm:p-4 lg:p-6 overflow-y-auto" style={{ height: 'calc(100vh - 65px)' }}>
            {historyApi.loading && (
              <div className="fixed top-20 right-4 z-50">
                <LoadingSpinner text="Loading history..." />
              </div>
            )}

          {activeTab === "upload" && (
            <UploadCard
              uploadedFile={uploadedFile}
              setUploadedFile={setUploadedFile}
              isLoading={isLoading}
              onUploadAndExtract={handleUploadAndExtract}
              uploadError={uploadError}
              onRetry={handleUploadAndExtract}
            />
          )}

          {activeTab === "chat" && (
            <ChatInterface
              questionInput={questionInput}
              setQuestionInput={setQuestionInput}
              isLoading={isLoading}
              setIsLoading={setIsLoading}
              chatMessages={chatMessages}
              activeChatId={activeChatId}
              onNewMessage={handleNewMessage}
              extractedQuestion={extractedQuestion}
              aiResponse={aiResponse}
            />
          )}

          {activeTab === "analytics" && <ParentAnalytics />}

          {activeTab === "practice" && (
            practiceSession ? (
              <PracticeSession
                session={practiceSession}
                onAnswerSubmit={handleAnswerSubmit}
                onGenerateMore={() => handleStartPractice(practiceSession.topic, false, selectedGrade)}
                onEndSession={() => setPracticeSession(null)}
                onGoBack={() => setPracticeSession(null)}
                isLoading={isLoading}
              />
            ) : viewingHistory ? (
              <div className="max-w-4xl mx-auto">
                <div className="flex items-center gap-3 mb-6">
                  <Button variant="outline" size="sm" onClick={() => setViewingHistory(null)}>
                    <ArrowLeft className="w-4 h-4" />
                  </Button>
                  <div>
                    <h1 className="text-3xl font-bold">Practice History</h1>
                    <p className="text-muted-foreground">{viewingHistory.title}</p>
                  </div>
                </div>
                <div className="space-y-6">
                  <Card className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <h3 className="font-semibold mb-2 text-gray-900 dark:text-gray-100">Date</h3>
                        <p className="text-sm text-gray-700 dark:text-gray-300">{new Date(viewingHistory.timestamp).toLocaleDateString()}</p>
                      </div>
                      <div>
                        <h3 className="font-semibold mb-2 text-gray-900 dark:text-gray-100">Topic</h3>
                        <p className="text-sm text-gray-700 dark:text-gray-300">{viewingHistory.question}</p>
                      </div>
                      <div>
                        <h3 className="font-semibold mb-2 text-gray-900 dark:text-gray-100">Final Score</h3>
                        <p className="text-sm text-gray-700 dark:text-gray-300">
                          {(() => {
                            try {
                              if (viewingHistory.response && viewingHistory.response.startsWith('{')) {
                                const data = JSON.parse(viewingHistory.response);
                                return `${data.score || 0}/${data.questions?.length || 0}`;
                              }
                            } catch (e) {}
                            return viewingHistory.response;
                          })()}
                        </p>
                      </div>
                    </div>
                  </Card>
                  
                  <Card className="p-6">
                    <h3 className="font-semibold mb-4 text-gray-900 dark:text-gray-100">Questions & Answers</h3>
                    {(() => {
                      try {
                        let sessionData = {};
                        
                        // Parse session data from database if available
                        if (viewingHistory.response && typeof viewingHistory.response === 'string' && viewingHistory.response.startsWith('{')) {
                          sessionData = JSON.parse(viewingHistory.response);
                        }
                        
                        if (sessionData.questions && sessionData.corrections) {
                          return (
                            <div className="space-y-4">
                              {sessionData.questions.map((question, index) => {
                                const correction = sessionData.corrections[index];
                                return (
                                  <Card key={index} className={`p-4 ${
                                    correction?.correct ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-700' : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-700'
                                  }`}>
                                    <div className="flex items-start gap-3">
                                      {correction?.correct ? (
                                        <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                                          <span className="text-white text-sm">✓</span>
                                        </div>
                                      ) : (
                                        <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0">
                                          <span className="text-white text-sm">✕</span>
                                        </div>
                                      )}
                                      <div className="flex-1">
                                        <h4 className="font-semibold mb-2 text-gray-900 dark:text-gray-100">
                                          Question {index + 1}: {question.replace(/^["']?question["']?\s*:\s*["']?/i, '').replace(/^["']|["']$/g, '')}
                                        </h4>
                                        <p className="text-sm mb-2 text-gray-700 dark:text-gray-300">
                                          <span className="font-medium">Your answer:</span> {correction?.answer || 'No answer recorded'}
                                        </p>
                                        <div className="bg-slate-200 dark:bg-slate-700 p-3 rounded border">
                                          <p className="text-sm text-gray-900 dark:text-gray-100">{correction?.feedback || 'No feedback available'}</p>
                                        </div>
                                      </div>
                                    </div>
                                  </Card>
                                );
                              })}
                            </div>
                          );
                        }
                      } catch (e) {
                        // Fallback for old format
                      }
                      return (
                        <div className="bg-slate-100 dark:bg-slate-800 p-4 rounded-lg">
                          <p className="text-sm text-gray-900 dark:text-gray-100 mb-2">
                            <span className="font-medium">Session:</span> {viewingHistory.question}
                          </p>
                          <p className="text-sm text-gray-900 dark:text-gray-100">
                            <span className="font-medium">Result:</span> {viewingHistory.response}
                          </p>
                          <p className="text-xs text-gray-600 dark:text-gray-400 mt-3">
                            This is an older session format. New sessions will show detailed questions and answers.
                          </p>
                        </div>
                      );
                    })()}
                  </Card>
                </div>
              </div>
            ) : (
              <div className="max-w-4xl mx-auto">
                <div className="text-center mb-8">
                  <h1 className="text-3xl font-bold mb-4">Practice Session</h1>
                  <p className="text-muted-foreground mb-6">
                    Choose a subject or generate questions based on your recent chat.
                  </p>
                  
                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold mb-3">Choose Grade Level</h3>
                      <div className="grid grid-cols-3 md:grid-cols-5 gap-2 mb-4">
                        {[1,2,3,4,5,6,7,8,9].map(grade => (
                          <button
                            key={grade}
                            onClick={() => setSelectedGrade(grade)}
                            className={`p-2 border rounded-lg transition-colors ${
                              selectedGrade === grade 
                                ? 'bg-primary text-primary-foreground' 
                                : 'hover:bg-accent'
                            }`}
                          >
                            Grade {grade}
                          </button>
                        ))}
                      </div>
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-semibold mb-3">Choose Subject</h3>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {["Mathematics", "Science", "English", "Kiswahili"].map(subject => (
                          <button
                            key={subject}
                            onClick={() => handleStartPractice(subject, false, selectedGrade)}
                            disabled={isLoading}
                            className="p-4 border rounded-lg hover:bg-accent transition-colors disabled:opacity-50"
                          >
                            <div className="text-lg font-medium">{subject}</div>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  
                  <div className="border-t pt-6">
                    <h3 className="text-lg font-semibold mb-3">Generate Custom Questions</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Ask for practice questions on any specific topic
                    </p>
                    <div className="space-y-3">
                      <Textarea
                        value={questionInput}
                        onChange={(e) => setQuestionInput(e.target.value)}
                        placeholder="e.g., 'Generate 5 algebra questions about solving linear equations' or 'Create questions about photosynthesis'"
                        className="w-full resize-none h-20"
                      />
                      <button
                        onClick={() => {
                          if (questionInput.trim()) {
                            handleStartPractice(questionInput, false, selectedGrade);
                            setQuestionInput('');
                          }
                        }}
                        disabled={isLoading || !questionInput.trim()}
                        className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                      >
                        {isLoading ? "Generating..." : "Generate Questions"}
                      </button>
                    </div>
                  </div>
                  
                  {activeChatId && chatMessages[activeChatId]?.length > 0 && (
                    <div className="border-t pt-6">
                      <p className="text-sm text-muted-foreground mb-4">
                        Generate practice questions based on your recent chat
                      </p>
                      <button
                        onClick={() => handleStartPractice(undefined, true, selectedGrade)}
                        disabled={isLoading}
                        className="px-6 py-3 bg-secondary text-secondary-foreground rounded-lg hover:bg-secondary/90 transition-colors disabled:opacity-50"
                      >
                        {isLoading ? "Generating..." : "Practice from Chat"}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )
          )}
          </main>
        </div>

        <ProfileModal
          isOpen={showProfileModal}
          onClose={() => setShowProfileModal(false)}
          user={user}
          onUpdateProfile={handleUpdateProfile}
          onChangePassword={handleChangePassword}
        />
      </div>
    </ErrorBoundary>
  );
};

export default MainApp;
