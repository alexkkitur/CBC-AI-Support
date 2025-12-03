import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Bot, Image, Brain, Sparkles, Users, Trophy } from "lucide-react";

interface IndexProps {
  onShowAuthModal: () => void;
}

const Index = ({ onShowAuthModal }: IndexProps) => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background">
      {/* Header */}
      <nav className="border-b border-border/40 backdrop-blur-xl bg-card/50 sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center">
                <Bot className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold bg-gradient-primary bg-clip-text text-transparent">
                CBC AI Support
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Badge variant="outline" className="gap-1.5 border-success/50 text-success">
                <div className="w-2 h-2 rounded-full bg-success animate-pulse" />
                Healthy
              </Badge>
              <Button variant="outline" className="gap-2" onClick={onShowAuthModal}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                </svg>
                Login
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="container mx-auto px-4 py-20">
        <div className="max-w-4xl mx-auto text-center mb-16 animate-slide-up">
          <h1 className="text-5xl md:text-6xl font-bold mb-6 bg-gradient-primary bg-clip-text text-transparent">
            Welcome to CBC AI Support
          </h1>
          <p className="text-xl text-muted-foreground mb-8">
            Your intelligent learning companion for the Competency-Based Curriculum
          </p>
          <div className="flex gap-4 justify-center">
            <Button size="lg" className="gap-2 gradient-primary text-white hover:opacity-90 transition-opacity" onClick={onShowAuthModal}>
              <Sparkles className="w-5 h-5" />
              Get Started
            </Button>
            <Button size="lg" variant="outline" className="gap-2" onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}>
              Learn More
            </Button>
          </div>
        </div>

        {/* Features Grid */}
        <div id="features" className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          <Card className="glass-card p-6 hover:shadow-lg transition-shadow animate-fade-in">
            <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center mb-4">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-xl font-semibold mb-2">AI-Powered Tutoring</h3>
            <p className="text-muted-foreground">
              Get instant help with assignments and concepts
            </p>
          </Card>

          <Card className="glass-card p-6 hover:shadow-lg transition-shadow animate-fade-in" style={{ animationDelay: '0.1s' }}>
            <div className="w-12 h-12 rounded-xl gradient-secondary flex items-center justify-center mb-4">
              <Image className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Image & PDF Support</h3>
            <p className="text-muted-foreground">
              Upload your homework and get detailed explanations
            </p>
          </Card>

          <Card className="glass-card p-6 hover:shadow-lg transition-shadow animate-fade-in" style={{ animationDelay: '0.2s' }}>
            <div className="w-12 h-12 rounded-xl gradient-accent flex items-center justify-center mb-4">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <h3 className="text-xl font-semibold mb-2">Practice Questions</h3>
            <p className="text-muted-foreground">
              Generate similar problems to master any concept
            </p>
          </Card>
        </div>

        {/* Additional Features */}
        <div id="additional-features" className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="glass-card p-8 animate-fade-in" style={{ animationDelay: '0.3s' }}>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <Users className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Parent Dashboard</h3>
                <p className="text-muted-foreground">
                  Track your child's progress with detailed analytics and insights
                </p>
              </div>
            </div>
          </Card>

          <Card className="glass-card p-8 animate-fade-in" style={{ animationDelay: '0.4s' }}>
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center flex-shrink-0">
                <Trophy className="w-6 h-6 text-accent" />
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Gamified Learning</h3>
                <p className="text-muted-foreground">
                  Earn XP, level up, and unlock achievements as you learn
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* CTA Section */}
        <div className="mt-16 text-center">
          <Card className="glass-card p-12 max-w-2xl mx-auto">
            <h2 className="text-3xl font-bold mb-4">Ready to start learning?</h2>
            <p className="text-muted-foreground mb-6">
              Join thousands of students using CBC AI Support to excel in their studies
            </p>
            <Button size="lg" className="gap-2 gradient-primary text-white hover:opacity-90" onClick={onShowAuthModal}>
              <Sparkles className="w-5 h-5" />
              Create Free Account
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Index;
