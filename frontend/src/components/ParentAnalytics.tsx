import { useState, useEffect } from "react";
import { useAPI } from "@/context/APIContext";
import { useAuth } from "@/context/AuthContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Clock, BookOpen, Sparkles, Target, TrendingUp, Download, Trophy, Brain, AlertCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";

const ParentAnalytics = () => {
  const { toast } = useToast();
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('monthly');
  const { API_BASE_URL } = useAPI();
  const { user } = useAuth();

  const generateRealAnalytics = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/analytics/practice`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined
      });
      
      if (res.ok) {
        const data = await res.json();
        return data;
      }
    } catch (error) {
      console.error('Failed to fetch practice analytics:', error);
    }
    
    // Fallback to basic calculation from history endpoint
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/history`, {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined
      });
      
      if (res.ok) {
        const historyData = await res.json();
        // Get detailed practice data from localStorage
        const practiceHistory = JSON.parse(localStorage.getItem('practiceHistory') || '[]');
        console.log('Practice history data:', practiceHistory);
        
        const totalSessions = practiceHistory.length;
        const subjects = {};
        let totalScore = 0;
        let totalPossible = 0;
        
        practiceHistory.forEach(session => {
          console.log('Processing session:', session);
          subjects[session.topic] = (subjects[session.topic] || 0) + 1;
          
          if (session.corrections && session.corrections.length > 0) {
            const correctAnswers = session.corrections.filter(c => c.correct).length;
            console.log(`Session ${session.topic}: ${correctAnswers}/${session.corrections.length} correct`);
            totalScore += correctAnswers;
            totalPossible += session.corrections.length;
          } else {
            // Fallback to session score if no detailed corrections
            console.log(`Session ${session.topic}: fallback ${session.score}/${session.total}`);
            totalScore += session.score || 0;
            totalPossible += session.total || 0;
          }
        });
        
        console.log(`Total accuracy: ${totalScore}/${totalPossible} = ${totalPossible > 0 ? Math.round((totalScore / totalPossible) * 100) : 0}%`);
        
        const accuracy = totalPossible > 0 ? Math.round((totalScore / totalPossible) * 100) : 0;
        const topSubject = Object.keys(subjects).reduce((a, b) => subjects[a] > subjects[b] ? a : b, 'None');
        
        // Generate insights based on real data
        const insights = [];
        if (accuracy >= 80) {
          insights.push({
            icon: Trophy,
            type: 'success',
            title: 'Excellent Performance',
            description: `${accuracy}% accuracy rate shows strong understanding!`
          });
        } else if (accuracy >= 60) {
          insights.push({
            icon: Brain,
            type: 'info', 
            title: 'Good Progress',
            description: `${accuracy}% accuracy rate. Keep practicing to improve!`
          });
        } else if (totalSessions > 0) {
          insights.push({
            icon: AlertCircle,
            type: 'warning',
            title: 'Needs Improvement',
            description: `${accuracy}% accuracy rate. Focus on fundamentals.`
          });
        }
        
        // Simple accuracy calculation
        const practiceData = JSON.parse(localStorage.getItem('practiceHistory') || '[]');
        let totalCorrect = 0, totalQuestions = 0;
        practiceData.forEach(session => {
          if (session.score && session.total) {
            totalCorrect += session.score;
            totalQuestions += session.total;
          }
        });
        const simpleAccuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
        
        return {
          totalStudyTime: `${Math.round(totalSessions * 10)} mins`,
          completedTasks: totalSessions,
          subjectsCovered: Object.keys(subjects).length,
          aiInteractions: historyData.history?.length || 0,
          consistencyScore: Math.min(100, totalSessions * 15 + simpleAccuracy),
          accuracy: simpleAccuracy,
          studyBehavior: {
            mostActiveTime: 'Various times',
            preferredSubjects: topSubject,
            avgSessionLength: totalSessions > 0 ? `${Math.round(totalPossible / totalSessions)} questions` : 'No sessions'
          },
          insights: insights.length > 0 ? insights : [{
            icon: AlertCircle,
            type: 'info',
            title: 'Start Practicing',
            description: 'Complete practice sessions to see detailed insights.'
          }]
        };
      }
    } catch (error) {
      console.error('Failed to fetch history:', error);
    }
    
    // Final fallback
    return {
      totalStudyTime: '0h 0m',
      completedTasks: 0,
      subjectsCovered: 0,
      aiInteractions: 0,
      consistencyScore: 0,
      accuracy: 0,
      studyBehavior: {
        mostActiveTime: 'No data',
        preferredSubjects: 'None',
        avgSessionLength: 'No sessions'
      },
      insights: [{
        icon: AlertCircle,
        type: 'info',
        title: 'No Data Available',
        description: 'Complete some practice sessions to see analytics.'
      }]
    };
  };

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch(`${API_BASE_URL}/analytics/parent?range=${timeRange}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined
        });

        if (!res.ok) {
          const realData = await generateRealAnalytics();
          setAnalyticsData(realData);
        } else {
          const data = await res.json();
          
          // If backend doesn't provide accuracy, calculate from history
          if (!data.accuracy || data.accuracy === 0) {
            try {
              const historyRes = await fetch(`${API_BASE_URL}/history`, {
                headers: token ? { Authorization: `Bearer ${token}` } : undefined
              });
              
              if (historyRes.ok) {
                const historyData = await historyRes.json();
                const practiceItems = historyData.history?.filter(item => 
                  item.question && item.question.includes('Practice Session')
                ) || [];
                
                let totalScore = 0, totalPossible = 0;
                practiceItems.forEach(item => {
                  const scoreMatch = item.question.match(/Score: (\d+)\/(\d+)/);
                  if (scoreMatch) {
                    totalScore += parseInt(scoreMatch[1]);
                    totalPossible += parseInt(scoreMatch[2]);
                  }
                });
                
                const calculatedAccuracy = totalPossible > 0 ? Math.round((totalScore / totalPossible) * 100) : 0;
                data.accuracy = calculatedAccuracy;
              }
            } catch (error) {
              // Silent fallback
            }
          }
          
          setAnalyticsData(data);
        }
      } catch (err) {
        const realData = await generateRealAnalytics();
        setAnalyticsData(realData);
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
    
    // Set up real-time updates
    const interval = setInterval(fetchAnalytics, 30000); // Update every 30 seconds
    
    // Listen for practice completion events
    const handlePracticeComplete = () => {
      setTimeout(fetchAnalytics, 1000); // Refresh after 1 second delay
    };
    
    window.addEventListener('practiceCompleted', handlePracticeComplete);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener('practiceCompleted', handlePracticeComplete);
    };
  }, [timeRange]);

  const downloadReport = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`${API_BASE_URL}/analytics/report?range=${timeRange}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      if (!res.ok) {
        console.error('Report endpoint failed, fallback');
        // fallback to client-side download of a simple JSON
        const blob = new Blob([JSON.stringify(analyticsData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `learning-report-${timeRange}.json`;
        a.click();
        URL.revokeObjectURL(url);
        return;
      }

      const payload = await res.json();
      // If backend provides a download_url, open it; otherwise fallback to JSON download
      if (payload.download_url) {
        // If it's a relative path, prefix API base
        const apiHost = API_BASE_URL && API_BASE_URL.endsWith('/api') ? API_BASE_URL.slice(0, -4) : API_BASE_URL;
        const downloadUrl = payload.download_url.startsWith('/') ? `${apiHost}${payload.download_url}` : payload.download_url;

        // Fetch the protected file using the stored token (navigation/open won't include custom headers)
        try {
          const fileRes = await fetch(`${downloadUrl}?range=${timeRange}`, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });

          if (fileRes.ok) {
            const blob = await fileRes.blob();
            const contentType = fileRes.headers.get('content-type') || '';
            const ext = contentType.includes('csv') ? 'csv' : 'pdf';
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `learning-report-${timeRange}.${ext}`;
            a.click();
            URL.revokeObjectURL(url);
            return;
          }
        } catch (err) {
          console.error('Protected download failed, falling back to open()', err);
        }

        // Final fallback: open the URL in a new tab (may be 401 if protected)
        window.open(downloadUrl, '_blank');
        return;
      }

      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `learning-report-${timeRange}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Download failed, fallback to JSON', err);
    }
  };

  const shareByEmail = async () => {
    setShowEmailDialog(true);
  };

  // Email dialog state and handlers
  const [showEmailDialog, setShowEmailDialog] = useState(false);
  const [shareEmailValue, setShareEmailValue] = useState('');
  const sendEmailFromDialog = async () => {
    try {
      const token = localStorage.getItem('token');
      const email = shareEmailValue?.trim();
      if (!email) {
        toast({ title: 'Missing email', description: 'Please enter a recipient email', variant: 'destructive' });
        return;
      }

      const res = await fetch(`${API_BASE_URL}/analytics/report/email`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ range: timeRange, to: email })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        toast({ title: 'Failed to send report', description: err.error || err.message || 'An error occurred', variant: 'destructive' });
        return;
      }

      const payload = await res.json();
      toast({ title: 'Report sent', description: payload.message || 'Report emailed successfully' });
      setShowEmailDialog(false);
      setShareEmailValue('');
    } catch (err) {
      console.error('Share by email failed', err);
      toast({ title: 'Failed to share report', description: 'Network or server error occurred', variant: 'destructive' });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-primary flex items-center justify-center">
            <Target className="w-8 h-8 text-white animate-pulse" />
          </div>
          <p className="text-muted-foreground">Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-slide-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold mb-2">Learning Analytics</h2>
          <p className="text-muted-foreground">
            Track your child's progress and learning patterns
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={downloadReport} className="gap-2">
            <Download className="w-4 h-4" />
            Download Report
          </Button>
          <Button variant="outline" onClick={shareByEmail} className="gap-2">
            Share by email
          </Button>
        </div>
      </div>

      {/* Email share dialog */}
      <Dialog open={showEmailDialog} onOpenChange={setShowEmailDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share Report by Email</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label>Recipient email</Label>
              <Input value={shareEmailValue} onChange={(e:any) => setShareEmailValue(e.target.value)} placeholder="parent@example.com" />
            </div>
            <p className="text-sm text-muted-foreground">The report PDF will be generated and attached to the email.</p>
          </div>
          <DialogFooter>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowEmailDialog(false)}>Cancel</Button>
              <Button onClick={sendEmailFromDialog}>Send</Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Time Range Tabs */}
      <Tabs defaultValue="monthly" onValueChange={setTimeRange} className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-3">
          <TabsTrigger value="weekly">Weekly</TabsTrigger>
          <TabsTrigger value="monthly">Monthly</TabsTrigger>
          <TabsTrigger value="yearly">Yearly</TabsTrigger>
        </TabsList>

        <TabsContent value={timeRange} className="mt-6 space-y-6">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="glass-card p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-primary" />
                </div>
                <span className="text-sm text-muted-foreground">Study Time</span>
              </div>
              <p className="text-2xl font-bold">{analyticsData.totalStudyTime}</p>
              <Badge variant="outline" className="mt-2 text-success border-success/50">
                <TrendingUp className="w-3 h-3 mr-1" />
                +12% this week
              </Badge>
            </Card>

            <Card className="glass-card p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-secondary/10 flex items-center justify-center">
                  <Target className="w-5 h-5 text-secondary" />
                </div>
                <span className="text-sm text-muted-foreground">Tasks Done</span>
              </div>
              <p className="text-2xl font-bold">{analyticsData.completedTasks}</p>
              <Badge variant="outline" className="mt-2 text-success border-success/50">
                <TrendingUp className="w-3 h-3 mr-1" />
                +8 tasks
              </Badge>
            </Card>

            <Card className="glass-card p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-accent" />
                </div>
                <span className="text-sm text-muted-foreground">Subjects</span>
              </div>
              <p className="text-2xl font-bold">{analyticsData.subjectsCovered}</p>
              <p className="text-xs text-muted-foreground mt-2">Across curriculum</p>
            </Card>

            <Card className="glass-card p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-xl bg-info/10 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-info" />
                </div>
                <span className="text-sm text-muted-foreground">Accuracy</span>
              </div>
              <p className="text-2xl font-bold">{analyticsData.accuracy || 0}%</p>
              <p className="text-xs text-muted-foreground mt-2">Correct answers</p>
            </Card>
          </div>

          {/* Study Behavior */}
          <Card className="glass-card p-6">
            <h3 className="text-xl font-semibold mb-4">Study Behavior</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Most Active Time</p>
                <p className="font-medium">{analyticsData.studyBehavior.mostActiveTime}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Preferred Subjects</p>
                <p className="font-medium">{analyticsData.studyBehavior.preferredSubjects}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Avg. Session Length</p>
                <p className="font-medium">{analyticsData.studyBehavior.avgSessionLength}</p>
              </div>
            </div>
          </Card>

          {/* Consistency Score */}
          <Card className="glass-card p-6">
            <h3 className="text-xl font-semibold mb-4">Consistency Score</h3>
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <div className="h-4 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full gradient-primary rounded-full transition-all duration-500"
                    style={{ width: `${analyticsData?.consistencyScore || 0}%` }}
                  />
                </div>
              </div>
              <span className="text-2xl font-bold">{analyticsData?.consistencyScore || 0}%</span>
            </div>
            <p className="text-sm text-muted-foreground mt-2">
              Based on study frequency and engagement
            </p>
          </Card>

          {/* Insights */}
          <div className="space-y-4">
            <h3 className="text-xl font-semibold">Insights & Recommendations</h3>
            {analyticsData.insights.map((insight: any, index: number) => {
              const Icon = insight.icon;
              const colorClasses = {
                success: 'bg-success/10 text-success border-success/20',
                info: 'bg-info/10 text-info border-info/20',
                warning: 'bg-warning/10 text-warning border-warning/20'
              };

              return (
                <Card
                  key={index}
                  className={`p-5 border-l-4 ${colorClasses[insight.type as keyof typeof colorClasses]}`}
                >
                  <div className="flex items-start gap-4">
                    <Icon className="w-6 h-6 flex-shrink-0 mt-1" />
                    <div>
                      <h4 className="font-semibold mb-1">{insight.title}</h4>
                      <p className="text-sm text-muted-foreground">{insight.description}</p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ParentAnalytics;
