import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Loader2, Bot, User as UserIcon, Sparkles, Copy, ThumbsUp, ThumbsDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import ReactMarkdown from 'react-markdown';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

interface ChatInterfaceProps {
  questionInput: string;
  setQuestionInput: (value: string) => void;
  isLoading: boolean;
  setIsLoading: (value: boolean) => void;
  chatMessages: Record<string, Message[]>;
  activeChatId: string | null;
  onNewMessage: (message: Message) => void;
  extractedQuestion?: string;
  aiResponse?: string;
}

const ChatInterface = ({
  questionInput,
  setQuestionInput,
  isLoading,
  chatMessages,
  activeChatId,
  onNewMessage,
  extractedQuestion,
  aiResponse
}: ChatInterfaceProps) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { toast } = useToast();

  const currentMessages = activeChatId ? chatMessages[activeChatId] || [] : [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentMessages, extractedQuestion, aiResponse]);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + 'px';
    }
  }, [questionInput]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionInput.trim() || isLoading) return;

    const userMessage: Message = {
      role: 'user',
      content: questionInput,
      timestamp: new Date()
    };

    onNewMessage(userMessage);
    setQuestionInput('');
  };

  const handleCopyMessage = (content: string) => {
    navigator.clipboard.writeText(content);
    toast({
      title: "Copied to clipboard",
      description: "Message content has been copied."
    });
  };

  const renderMessage = (message: Message, index: number) => {
    const isUser = message.role === 'user';

    return (
      <div
        key={index}
        className={`flex gap-3 mb-6 animate-slide-up ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
      >
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
          isUser ? 'bg-gradient-secondary' : 'bg-gradient-primary'
        }`}>
          {isUser ? (
            <UserIcon className="w-5 h-5 text-white" />
          ) : (
            <Bot className="w-5 h-5 text-white" />
          )}
        </div>

        <Card className={`flex-1 p-4 ${isUser ? 'bg-primary/5' : 'glass-card'}`}>
          <div className="prose prose-sm max-w-none">
            {isUser ? (
              <p className="text-foreground">{message.content}</p>
            ) : (
              <div className="text-foreground">
                <ReactMarkdown>
                  {message.content}
                </ReactMarkdown>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border/40">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 gap-2"
              onClick={() => handleCopyMessage(message.content)}
            >
              <Copy className="w-3 h-3" />
              Copy
            </Button>
            {!isUser && (
              <>
                <Button variant="ghost" size="sm" className="h-8">
                  <ThumbsUp className="w-3 h-3" />
                </Button>
                <Button variant="ghost" size="sm" className="h-8">
                  <ThumbsDown className="w-3 h-3" />
                </Button>
              </>
            )}
          </div>
        </Card>
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full max-w-4xl mx-auto">
      {/* Messages Area */}
      <ScrollArea className="flex-1 px-4 py-6">
        {currentMessages.length === 0 && !extractedQuestion && (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <div className="w-20 h-20 rounded-2xl bg-gradient-primary flex items-center justify-center mb-4">
              <Sparkles className="w-10 h-10 text-white" />
            </div>
            <h3 className="text-2xl font-bold mb-2">Start a Conversation</h3>
            <p className="text-muted-foreground max-w-md">
              Ask me anything about your homework, or upload an assignment to get started!
            </p>
          </div>
        )}

        {extractedQuestion && (
          <Card className="glass-card p-4 mb-6">
            <Badge variant="outline" className="mb-2">Extracted Question</Badge>
            <p className="text-foreground">{extractedQuestion}</p>
          </Card>
        )}

        {aiResponse && (
          <Card className="glass-card p-4 mb-6">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-primary flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <span className="font-semibold">AI Response</span>
            </div>
            <div className="prose prose-sm max-w-none text-foreground">
              <ReactMarkdown>
                {aiResponse}
              </ReactMarkdown>
            </div>
          </Card>
        )}

        {currentMessages.map((message, index) => renderMessage(message, index))}

        {isLoading && (
          <div className="flex gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <Card className="glass-card p-4">
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-muted-foreground">Thinking...</span>
              </div>
            </Card>
          </div>
        )}

        <div ref={messagesEndRef} />
      </ScrollArea>

      {/* Input Area */}
      <div className="border-t border-border/40 bg-card/50 backdrop-blur-xl p-4">
        <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
          <div className="flex gap-2">
            <Textarea
              ref={textareaRef}
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              placeholder="Ask a question about your homework..."
              className="resize-none min-h-[52px] max-h-[120px]"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(e);
                }
              }}
              disabled={isLoading}
            />
            <Button
              type="submit"
              size="icon"
              className="gradient-primary text-white hover:opacity-90 h-[52px] w-[52px] flex-shrink-0"
              disabled={!questionInput.trim() || isLoading}
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChatInterface;
