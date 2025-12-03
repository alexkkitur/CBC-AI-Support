import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, XCircle, Loader2, Trophy, ArrowRight, RotateCcw, ArrowLeft, RefreshCw } from "lucide-react";

interface PracticeSessionProps {
  session: {
    topic: string;
    questions: string[];
    currentQuestion: number;
    score: number;
    corrections: Array<{ question?: string; answer: string; correct: boolean; feedback: string }>;
  };
  onAnswerSubmit: (answer: string, questionIndex: number) => void;
  onGenerateMore: () => void;
  onEndSession: () => void;
  onGoBack?: () => void;
  isLoading: boolean;
}

const PracticeSession = ({
  session,
  onAnswerSubmit,
  onGenerateMore,
  onEndSession,
  onGoBack,
  isLoading
}: PracticeSessionProps) => {
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [showExplanation, setShowExplanation] = useState(false);
  const [showRetry, setShowRetry] = useState(false);
  const [showNotification, setShowNotification] = useState(false);
  const [notificationTimer, setNotificationTimer] = useState(3);
  const [showChatArea, setShowChatArea] = useState(false);
  const [chatInput, setChatInput] = useState('');

  const currentQuestionIndex = session.currentQuestion - 1;
  const isSessionComplete = session.currentQuestion > session.questions.length;
  const hasCorrection = session.corrections.length > currentQuestionIndex && session.corrections[currentQuestionIndex];
  const currentQuestion = session.questions[currentQuestionIndex];
  const progressPercentage = ((session.currentQuestion - 1) / session.questions.length) * 100;

  useEffect(() => {
    if (hasCorrection) {
      const correction = session.corrections[currentQuestionIndex];
      setShowNotification(true);
      setNotificationTimer(3);
      
      const timer = setInterval(() => {
        setNotificationTimer(prev => {
          if (prev <= 1) {
            setShowNotification(false);
            if (!correction?.correct) {
              setShowRetry(true);
            }
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      
      return () => clearInterval(timer);
    }
  }, [hasCorrection, currentQuestionIndex]);

  const handleSubmitAnswer = () => {
    if (currentAnswer.trim() && !isLoading) {
      onAnswerSubmit(currentAnswer, session.currentQuestion - 1);
      setCurrentAnswer('');
      setShowExplanation(false);
    }
  };

  const handleRetry = () => {
    setCurrentAnswer('');
    setShowRetry(false);
    session.corrections.pop();
  };

  // Debug logging
  console.log('Practice Session State:', {
    currentQuestion: session.currentQuestion,
    questionsLength: session.questions.length,
    currentQuestionIndex,
    currentQuestion,
    isSessionComplete,
    hasCorrection
  });

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-slide-up">
      {/* Header Card */}
      <Card className="glass-card p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            {onGoBack && (
              <Button variant="outline" size="sm" onClick={onGoBack}>
                <ArrowLeft className="w-4 h-4" />
              </Button>
            )}
            <div>
              <h2 className="text-2xl font-bold mb-1">Practice Session</h2>
              <p className="text-muted-foreground">{session.topic}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge className="gradient-primary text-white text-lg px-4 py-1">
              {session.score}/{session.questions.length}
            </Badge>
            <Button
              variant="outline"
              size="sm"
              onClick={onEndSession}
              className="text-destructive hover:text-destructive"
            >
              End Session
            </Button>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <div>
            <div className="flex justify-between text-sm text-muted-foreground mb-2">
              <span>Progress</span>
              <span>
                Question {Math.min(session.currentQuestion, session.questions.length)} of{' '}
                {session.questions.length}
              </span>
            </div>
            <Progress value={progressPercentage} className="h-2" />
          </div>
        </div>
      </Card>

      {!isSessionComplete ? (
        <>
          {/* Question Card */}
          <Card className="glass-card p-8">
            <div className="mb-6">
              <Badge variant="outline" className="mb-3">
                Question {session.currentQuestion}
              </Badge>
              <p className="text-lg font-medium">{currentQuestion || 'Loading question...'}</p>
            </div>

            {!hasCorrection ? (
              <div className="space-y-4">
                <Textarea
                  value={currentAnswer}
                  onChange={(e) => setCurrentAnswer(e.target.value)}
                  placeholder="Type your answer here..."
                  className="min-h-[120px]"
                  disabled={isLoading}
                />
                <Button
                  onClick={handleSubmitAnswer}
                  disabled={!currentAnswer.trim() || isLoading}
                  className="w-full gap-2 gradient-primary text-white hover:opacity-90"
                  size="lg"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Checking Answer...
                    </>
                  ) : (
                    <>
                      Submit Answer
                      <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Feedback */}
                {session.corrections[currentQuestionIndex] && (
                  <Card
                    className={`p-4 ${
                      session.corrections[currentQuestionIndex]?.correct
                        ? 'bg-green-50 border-green-200'
                        : 'bg-red-50 border-red-200'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {session.corrections[currentQuestionIndex]?.correct ? (
                        <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                          <CheckCircle2 className="w-5 h-5 text-white" />
                        </div>
                      ) : (
                        <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
                          <XCircle className="w-5 h-5 text-white" />
                        </div>
                      )}
                      <div className="flex-1">
                        <h4 className="font-semibold mb-2 text-lg">
                          {session.corrections[currentQuestionIndex]?.correct
                            ? '✅ Correct!'
                            : '❌ Wrong'}
                        </h4>
                        <p className="text-sm mb-3">
                          Your answer: {session.corrections[currentQuestionIndex]?.answer}
                        </p>
                        <div className="bg-slate-200 dark:bg-slate-700 p-3 rounded-lg border">
                          <p className="text-sm">{session.corrections[currentQuestionIndex]?.feedback}</p>
                        </div>
                      </div>
                    </div>
                  </Card>
                )}

                {showNotification && (
                  <div className={`p-4 rounded-lg text-center ${
                    session.corrections[currentQuestionIndex]?.correct
                      ? 'bg-green-100 text-green-800 border border-green-200'
                      : 'bg-red-100 text-red-800 border border-red-200'
                  }`}>
                    <div className="text-lg font-semibold mb-2">
                      {session.corrections[currentQuestionIndex]?.correct ? '✅ Correct!' : '❌ Wrong'}
                    </div>
                    <div className="text-sm">Next in {notificationTimer}s</div>
                  </div>
                )}

                {!showNotification && (
                  <div className="flex gap-3">
                    {showRetry && (
                      <Button
                        onClick={handleRetry}
                        variant="outline"
                        className="flex-1 gap-2 border-orange-200 text-orange-600 hover:bg-orange-50"
                        size="lg"
                      >
                        <RefreshCw className="w-5 h-5" />
                        Retry
                      </Button>
                    )}
                    {session.currentQuestion < session.questions.length && (
                      <Button
                        onClick={() => {
                          setShowExplanation(false);
                          setCurrentAnswer('');
                          setShowRetry(false);
                        }}
                        className="flex-1 gap-2 gradient-primary text-white hover:opacity-90"
                        size="lg"
                      >
                        Next Question
                        <ArrowRight className="w-5 h-5" />
                      </Button>
                    )}
                  </div>
                )}
              </div>
            )}
          </Card>
        </>
      ) : (
        /* Session Complete */
        <div className="space-y-6">
          <Card className="glass-card p-8 text-center">
            <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-gradient-primary flex items-center justify-center">
              <Trophy className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-3xl font-bold mb-2">Session Complete!</h2>
            <p className="text-xl text-muted-foreground mb-6">
              You scored {session.score} out of {session.questions.length}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                onClick={onGenerateMore}
                className="gap-2 gradient-primary text-white hover:opacity-90"
                size="lg"
              >
                <RotateCcw className="w-5 h-5" />
                Practice More
              </Button>
              <Button variant="outline" size="lg" onClick={onEndSession}>
                End Session
              </Button>
            </div>
          </Card>

          <Card className="glass-card p-6">
            <h3 className="text-xl font-bold mb-4">Review Your Answers</h3>
            <div className="space-y-4">
              {session.corrections.map((correction, index) => (
                <Card key={index} className={`p-4 ${
                  correction.correct ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-700' : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-700'
                }`}>
                  <div className="flex items-start gap-3">
                    {correction.correct ? (
                      <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                        <CheckCircle2 className="w-4 h-4 text-white" />
                      </div>
                    ) : (
                      <div className="w-6 h-6 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0">
                        <XCircle className="w-4 h-4 text-white" />
                      </div>
                    )}
                    <div className="flex-1">
                      <h4 className="font-semibold mb-2 text-gray-900 dark:text-gray-100">
                        Question {index + 1}: {session.questions[index]}
                      </h4>
                      <p className="text-sm mb-2 text-gray-700 dark:text-gray-300">
                        <span className="font-medium">Your answer:</span> {correction.answer}
                      </p>
                      <div className="bg-slate-200 dark:bg-slate-700 p-3 rounded border">
                        <p className="text-sm text-gray-900 dark:text-gray-100">{correction.feedback}</p>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default PracticeSession;
