import React, { useState, useEffect, useRef } from 'react';
import { motion, useInView, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  Rocket, 
  Clock,
  CheckCircle,
  ArrowRight,
  Star,
  Zap,
  Shield,
  Cpu,
  FileBarChart,
  MessageSquare,
  Globe,
  Trophy,
  Monitor,
  Database,
  Network,
  Brain,
  Eye,
  Command,
  Users,
  BarChart,
  Settings,
  Cloud,
  Lock,
  Layers,
  Terminal,
  Workflow,
  PieChart,
  Target,
  Lightbulb,
  Activity,
  ChevronDown,
  Play,
  Pause,
  X,
  AlertTriangle,
  Building,
  TrendingUp,
  Send,
  UserCheck,
  DollarSign,
  Mail,
  Phone,
  TrendingUp as TrendingUpIcon,
  Calendar,
  FileText,
  AlertCircle,
  CheckCircle2,
  Clock3,
  MessageCircle
} from 'lucide-react';

interface OSComponent {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  status: 'active' | 'standby' | 'processing';
  category: 'core' | 'intelligence' | 'interface' | 'governance';
}

interface AgentMessage {
  id: string;
  agentId: string;
  agentName: string;
  agentType: 'lead' | 'finance' | 'strategy' | 'email' | 'sales' | 'compliance' | 'human';
  content: string;
  timestamp: number;
  threadId: string;
  isDirectMessage?: boolean;
  targetAgent?: string;
  sentiment: 'positive' | 'neutral' | 'urgent' | 'success';
  actions?: AgentAction[];
}

interface AgentAction {
  type: 'analysis' | 'proposal' | 'execution' | 'approval' | 'escalation';
  description: string;
  status: 'pending' | 'completed' | 'failed';
  data?: any;
}

interface BusinessAgent {
  id: string;
  name: string;
  type: 'lead' | 'finance' | 'strategy' | 'email' | 'sales' | 'compliance' | 'human';
  status: 'active' | 'processing' | 'standby';
  currentTask: string;
  icon: React.ReactNode;
  color: string;
  metrics: {
    tasksCompleted: number;
    accuracy: number;
    speed: string;
  };
}

// Business Agents for Theatre Demo
const businessAgents: BusinessAgent[] = [
  {
    id: 'lead',
    name: 'LeadGenAgent',
    type: 'lead',
    status: 'processing',
    currentTask: 'Analyzing competitor intelligence',
    icon: <UserCheck className="w-5 h-5" />,
    color: 'text-blue-400',
    metrics: { tasksCompleted: 247, accuracy: 94, speed: '2.1s avg' }
  },
  {
    id: 'finance',
    name: 'FinanceAgent',
    type: 'finance',
    status: 'active',
    currentTask: 'Processing pricing models',
    icon: <DollarSign className="w-5 h-5" />,
    color: 'text-green-400',
    metrics: { tasksCompleted: 189, accuracy: 98, speed: '1.4s avg' }
  },
  {
    id: 'strategy',
    name: 'StrategyAgent',
    type: 'strategy',
    status: 'processing',
    currentTask: 'Market analysis in progress',
    icon: <Target className="w-5 h-5" />,
    color: 'text-purple-400',
    metrics: { tasksCompleted: 156, accuracy: 96, speed: '3.2s avg' }
  },
  {
    id: 'email',
    name: 'EmailAgent',
    type: 'email',
    status: 'standby',
    currentTask: 'Awaiting campaign instructions',
    icon: <Mail className="w-5 h-5" />,
    color: 'text-yellow-400',
    metrics: { tasksCompleted: 892, accuracy: 91, speed: '0.8s avg' }
  },
  {
    id: 'sales',
    name: 'SalesAgent',
    type: 'sales',
    status: 'active',
    currentTask: 'Optimizing outreach sequence',
    icon: <Phone className="w-5 h-5" />,
    color: 'text-orange-400',
    metrics: { tasksCompleted: 334, accuracy: 87, speed: '2.6s avg' }
  },
  {
    id: 'compliance',
    name: 'ComplianceAgent',
    type: 'compliance',
    status: 'processing',
    currentTask: 'Reviewing legal requirements',
    icon: <Shield className="w-5 h-5" />,
    color: 'text-red-400',
    metrics: { tasksCompleted: 78, accuracy: 99, speed: '4.1s avg' }
  },
  {
    id: 'human',
    name: 'Human Operator',
    type: 'human',
    status: 'active',
    currentTask: 'Monitoring AI operations',
    icon: <Users className="w-5 h-5" />,
    color: 'text-white',
    metrics: { tasksCompleted: 23, accuracy: 100, speed: 'Real-time' }
  }
];

// Live Theatre Conversation Data
const theatreConversation: AgentMessage[] = [
  {
    id: '1',
    agentId: 'lead',
    agentName: 'LeadGenAgent',
    agentType: 'lead',
    content: 'ALERT: Major competitor "TechFlow Solutions" just lost their biggest client - DataCorp ($2.4M ARR). Market intelligence shows 30-day transition period. This is a Category A opportunity.',
    timestamp: Date.now() - 180000,
    threadId: 'competitive-opportunity',
    sentiment: 'urgent',
    actions: [
      { type: 'analysis', description: 'DataCorp client analysis completed', status: 'completed' },
      { type: 'proposal', description: 'Opportunity assessment ready', status: 'completed' }
    ]
  },
  {
    id: '2',
    agentId: 'strategy',
    agentName: 'StrategyAgent',
    agentType: 'strategy',
    content: '@LeadGenAgent Confirmed. DataCorp profile: 500+ employees, financial services, budget $2-3M annually. Our platform is 73% feature match vs TechFlow. Recommended approach: enterprise direct sales with compliance-first positioning.',
    timestamp: Date.now() - 165000,
    threadId: 'competitive-opportunity',
    sentiment: 'positive',
    actions: [
      { type: 'analysis', description: 'Competitive gap analysis', status: 'completed' },
      { type: 'proposal', description: 'Go-to-market strategy drafted', status: 'completed' }
    ]
  },
  {
    id: '3',
    agentId: 'finance',
    agentName: 'FinanceAgent',
    agentType: 'finance',
    content: 'Revenue impact analysis: DataCorp represents 340% of our Q4 target if closed. Recommend 15% discount maximum, 60-day payment terms. Total deal value: $2.1M Year 1, $2.6M Year 2-3 with upsells. Board approval required above $2M.',
    timestamp: Date.now() - 150000,
    threadId: 'competitive-opportunity',
    sentiment: 'positive',
    actions: [
      { type: 'analysis', description: 'Revenue modeling completed', status: 'completed' },
      { type: 'proposal', description: 'Pricing strategy approved', status: 'completed' }
    ]
  },
  {
    id: '4',
    agentId: 'compliance',
    agentName: 'ComplianceAgent',
    agentType: 'compliance',
    content: 'CRITICAL: DataCorp is in financial services - requires SOC2 Type II, PCI DSS Level 1. Our current certifications expire in 45 days. Risk assessment: HIGH. Recommend immediate certification renewal + legal review before outreach.',
    timestamp: Date.now() - 135000,
    threadId: 'competitive-opportunity',
    sentiment: 'urgent',
    actions: [
      { type: 'analysis', description: 'Compliance requirements mapped', status: 'completed' },
      { type: 'escalation', description: 'Legal team notification sent', status: 'completed' }
    ]
  },
  {
    id: '5',
    agentId: 'human',
    agentName: 'Human Operator',
    agentType: 'human',
    content: '@all Good catch on compliance. I\'m overriding the timeline - let\'s get SOC2 renewal fast-tracked. @EmailAgent @SalesAgent hold all DataCorp outreach until compliance confirms green light. This is exactly why we have human-in-the-loop.',
    timestamp: Date.now() - 120000,
    threadId: 'competitive-opportunity',
    isDirectMessage: true,
    sentiment: 'neutral',
    actions: [
      { type: 'approval', description: 'Timeline override authorized', status: 'completed' },
      { type: 'execution', description: 'Compliance fast-track initiated', status: 'pending' }
    ]
  },
  {
    id: '6',
    agentId: 'email',
    agentName: 'EmailAgent',
    agentType: 'email',
    content: 'Outreach sequence paused per human operator. However, I\'ve prepared 3 campaign variants for DataCorp: 1) Compliance-focused (5 emails), 2) ROI-focused (4 emails), 3) Migration-assistance (7 emails). Each personalized with their TechFlow pain points. Ready to deploy on compliance approval.',
    timestamp: Date.now() - 105000,
    threadId: 'competitive-opportunity',
    sentiment: 'positive',
    actions: [
      { type: 'proposal', description: 'Campaign variants ready', status: 'completed' },
      { type: 'execution', description: 'Awaiting compliance clearance', status: 'pending' }
    ]
  },
  {
    id: '7',
    agentId: 'sales',
    agentName: 'SalesAgent',
    agentType: 'sales',
    content: 'LinkedIn intelligence: DataCorp CTO posted about "evaluating new platforms" 3 hours ago. Director of IT Operations is actively job searching (updated profile yesterday). Internal chaos = perfect timing. Sales sequence ready: intro call → demo → proposal → close. Estimated cycle: 21 days.',
    timestamp: Date.now() - 90000,
    threadId: 'competitive-opportunity',
    sentiment: 'success',
    actions: [
      { type: 'analysis', description: 'Social intelligence gathered', status: 'completed' },
      { type: 'proposal', description: 'Sales sequence optimized', status: 'completed' }
    ]
  },
  {
    id: '8',
    agentId: 'strategy',
    agentName: 'StrategyAgent',
    agentType: 'strategy',
    content: '@SalesAgent Perfect timing confirmation. Market window analysis shows 14-day optimal approach period before they start evaluating alternatives. @FinanceAgent can we expedite the board approval process? This deal could define our Q4.',
    timestamp: Date.now() - 75000,
    threadId: 'competitive-opportunity',
    sentiment: 'urgent',
    actions: [
      { type: 'analysis', description: 'Timing optimization complete', status: 'completed' }
    ]
  },
  {
    id: '9',
    agentId: 'compliance',
    agentName: 'ComplianceAgent',
    agentType: 'compliance',
    content: 'UPDATE: Legal fast-track approved. SOC2 renewal submitted - 72-hour expedited processing ($12K fee). PCI DSS confirmed valid until March 2025. GREEN LIGHT for DataCorp outreach with compliance disclaimers. Risk status: ACCEPTABLE.',
    timestamp: Date.now() - 60000,
    threadId: 'competitive-opportunity',
    sentiment: 'success',
    actions: [
      { type: 'execution', description: 'Compliance clearance granted', status: 'completed' },
      { type: 'approval', description: 'Outreach authorization issued', status: 'completed' }
    ]
  },
  {
    id: '10',
    agentId: 'human',
    agentName: 'Human Operator',
    agentType: 'human',
    content: 'Excellent work everyone. This is AI OS operating at peak efficiency - from market intelligence to risk mitigation to go-to-market in under 3 hours. @EmailAgent @SalesAgent you\'re cleared for coordinated outreach. Let\'s close this deal. Broadcasting this success to all agents as a case study.',
    timestamp: Date.now() - 45000,
    threadId: 'competitive-opportunity',
    sentiment: 'success',
    actions: [
      { type: 'approval', description: 'Final authorization granted', status: 'completed' },
      { type: 'execution', description: 'Case study broadcast initiated', status: 'completed' }
    ]
  }
];

const osComponents: OSComponent[] = [
  // Core System
  { id: 'kernel', name: 'AI Kernel', description: 'Central processing unit for all business logic', icon: <Brain className="w-5 h-5" />, status: 'active', category: 'core' },
  { id: 'memory', name: 'Knowledge Memory', description: 'Persistent learning and knowledge storage', icon: <Database className="w-5 h-5" />, status: 'active', category: 'core' },
  { id: 'scheduler', name: 'Task Scheduler', description: 'Intelligent workload distribution', icon: <Clock className="w-5 h-5" />, status: 'processing', category: 'core' },
  { id: 'network', name: 'Neural Network', description: 'Inter-agent communication layer', icon: <Network className="w-5 h-5" />, status: 'active', category: 'core' },
  
  // Intelligence Layer
  { id: 'decision', name: 'Decision Engine', description: 'Strategic business decision making', icon: <Target className="w-5 h-5" />, status: 'processing', category: 'intelligence' },
  { id: 'analytics', name: 'Analytics Agent', description: 'Real-time business intelligence', icon: <BarChart className="w-5 h-5" />, status: 'active', category: 'intelligence' },
  { id: 'prediction', name: 'Prediction Agent', description: 'Forecasting and trend analysis', icon: <Eye className="w-5 h-5" />, status: 'active', category: 'intelligence' },
  { id: 'optimization', name: 'Optimization Agent', description: 'Process improvement and efficiency', icon: <Zap className="w-5 h-5" />, status: 'processing', category: 'intelligence' },
  { id: 'learning', name: 'Learning Agent', description: 'Continuous adaptation and improvement', icon: <Lightbulb className="w-5 h-5" />, status: 'active', category: 'intelligence' },
  
  // Interface Layer
  { id: 'command', name: 'Command Center', description: 'Natural language business interface', icon: <Command className="w-5 h-5" />, status: 'active', category: 'interface' },
  { id: 'theatre', name: 'Theatre Monitor', description: 'Transparent operation visualization', icon: <Monitor className="w-5 h-5" />, status: 'active', category: 'interface' },
  { id: 'dashboard', name: 'Executive Dashboard', description: 'Real-time business overview', icon: <PieChart className="w-5 h-5" />, status: 'active', category: 'interface' },
  { id: 'workflow', name: 'Workflow Engine', description: 'Visual process orchestration', icon: <Workflow className="w-5 h-5" />, status: 'processing', category: 'interface' },
  
  // Governance Layer
  { id: 'security', name: 'Security Agent', description: 'Enterprise-grade protection', icon: <Shield className="w-5 h-5" />, status: 'active', category: 'governance' },
  { id: 'compliance', name: 'Compliance Monitor', description: 'Regulatory adherence tracking', icon: <Lock className="w-5 h-5" />, status: 'active', category: 'governance' },
  { id: 'audit', name: 'Audit Trail', description: 'Complete operation history', icon: <FileBarChart className="w-5 h-5" />, status: 'active', category: 'governance' },
  { id: 'governance', name: 'Governance Engine', description: 'Policy enforcement and control', icon: <Settings className="w-5 h-5" />, status: 'standby', category: 'governance' },
  { id: 'backup', name: 'Backup Agent', description: 'Continuous data protection', icon: <Cloud className="w-5 h-5" />, status: 'active', category: 'governance' },
  { id: 'performance', name: 'Performance Monitor', description: 'System health and optimization', icon: <Activity className="w-5 h-5" />, status: 'active', category: 'governance' }
];

const WaitlistLanding: React.FC = () => {
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [currentChallenge, setCurrentChallenge] = useState('');
  const [showProgressiveForm, setShowProgressiveForm] = useState(false);
  const [formStep, setFormStep] = useState(1);
  const [showTheatre, setShowTheatre] = useState(false);
  const [theatreRunning, setTheatreRunning] = useState(false);
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);
  const [visibleMessages, setVisibleMessages] = useState<AgentMessage[]>([]);
  const [theatreSpeed, setTheatreSpeed] = useState(1);
  const [humanJoined, setHumanJoined] = useState(false);
  
  const heroRef = useRef<HTMLElement>(null);
  const osRef = useRef<HTMLElement>(null);
  const migrationRef = useRef<HTMLElement>(null);
  const waitlistRef = useRef<HTMLElement>(null);
  
  const isHeroInView = useInView(heroRef, { once: true });
  const isOSInView = useInView(osRef, { once: true });
  const isMigrationInView = useInView(migrationRef, { once: true });
  const isWaitlistInView = useInView(waitlistRef, { once: true });

  const [stats] = useState({
    totalSignups: 4892,
    recentSignups: 247,
    avgProductivity: '340%',
    timeToDeployment: '24hrs'
  });

  // Theatre Animation Effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (theatreRunning && currentMessageIndex < theatreConversation.length) {
      interval = setInterval(() => {
        const nextMessage = theatreConversation[currentMessageIndex];
        setVisibleMessages(prev => [...prev, nextMessage]);
        setCurrentMessageIndex(prev => prev + 1);
      }, 3000 / theatreSpeed);
    }
    
    return () => clearInterval(interval);
  }, [theatreRunning, currentMessageIndex, theatreSpeed]);

  // Reset theatre when opened
  useEffect(() => {
    if (showTheatre && !theatreRunning) {
      setCurrentMessageIndex(0);
      setVisibleMessages([]);
      setHumanJoined(false);
    }
  }, [showTheatre, theatreRunning]);

  const getAgentColor = (agentType: string) => {
    switch (agentType) {
      case 'lead': return 'text-blue-400';
      case 'finance': return 'text-green-400';
      case 'strategy': return 'text-purple-400';
      case 'email': return 'text-yellow-400';
      case 'sales': return 'text-orange-400';
      case 'compliance': return 'text-red-400';
      case 'human': return 'text-white';
      default: return 'text-gray-400';
    }
  };

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'positive': return 'border-green-500/30 bg-green-500/5';
      case 'urgent': return 'border-red-500/30 bg-red-500/5 animate-pulse';
      case 'success': return 'border-blue-500/30 bg-blue-500/5';
      case 'neutral': return 'border-gray-500/30 bg-gray-500/5';
      default: return 'border-gray-500/30 bg-gray-500/5';
    }
  };

  const formatTimeAgo = (timestamp: number) => {
    const seconds = Math.floor((Date.now() - timestamp) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ago`;
  };

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      setShowProgressiveForm(true);
    }
  };

  const handleProgressiveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitted(true);
  };

  const toggleTheatre = () => {
    setShowTheatre(!showTheatre);
    if (!showTheatre) {
      setTheatreRunning(true);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'processing': return 'bg-yellow-500 animate-pulse';
      case 'standby': return 'bg-gray-500';
      default: return 'bg-gray-500';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'core': return 'border-blue-500/30 bg-blue-500/5';
      case 'intelligence': return 'border-purple-500/30 bg-purple-500/5';
      case 'interface': return 'border-green-500/30 bg-green-500/5';
      case 'governance': return 'border-orange-500/30 bg-orange-500/5';
      default: return 'border-gray-500/30 bg-gray-500/5';
    }
  };

  return (
    <div className="min-h-screen bg-black text-white overflow-hidden">
      {/* Animated Background */}
      <div className="fixed inset-0 bg-gradient-to-br from-slate-950 via-purple-950 to-slate-950">
        <div className="absolute inset-0">
          {[...Array(50)].map((_, i) => (
            <div
              key={i}
              className="absolute w-1 h-1 bg-blue-400 rounded-full opacity-20 animate-pulse"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 3}s`,
                animationDuration: `${2 + Math.random() * 3}s`
              }}
            />
          ))}
        </div>
      </div>

      {/* Hero Section */}
      <section ref={heroRef} className="relative min-h-screen flex items-center justify-center px-4 py-20">
        <div className="max-w-7xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={isHeroInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 1, ease: "easeOut" }}
          >
            <div className="mb-8">
              <motion.div 
                className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-red-500/20 to-orange-500/20 border border-red-500/30 rounded-full mb-6"
                animate={{ scale: [1, 1.02, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <AlertTriangle className="w-4 h-4 mr-2 text-red-400" />
                <span className="text-sm font-medium">DOS IS DYING. THE AI OS IS HERE.</span>
              </motion.div>
            </div>
            
            <h1 className="text-6xl md:text-8xl font-black mb-8 bg-gradient-to-r from-white via-blue-200 to-purple-200 bg-clip-text text-transparent leading-tight">
              NovaGent
              <br />
              <span className="text-4xl md:text-6xl font-normal">The AI OS</span>
            </h1>
            
            <div className="mb-12 space-y-6">
              <p className="text-xl md:text-2xl text-gray-200 max-w-4xl mx-auto leading-relaxed font-medium">
                Stop buying AI tools. <span className="text-blue-400 font-bold">Install the AI Operating System.</span>
              </p>
              
              <p className="text-lg md:text-xl text-gray-400 max-w-3xl mx-auto leading-relaxed">
                19 intelligent agents that <em>ARE</em> your business infrastructure. 
                Not software that runs on your OS—<span className="text-white font-semibold">this IS your OS.</span>
              </p>
            </div>
            
            <div className="flex flex-col md:flex-row gap-6 justify-center items-center mb-16">
              <motion.button
                onClick={() => waitlistRef.current?.scrollIntoView({ behavior: 'smooth' })}
                className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl font-semibold text-lg hover:scale-105 transition-transform duration-200 shadow-2xl shadow-blue-500/25"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                Install the AI OS
                <ArrowRight className="w-5 h-5 ml-2 inline" />
              </motion.button>
              
              <motion.button
                onClick={toggleTheatre}
                className="px-8 py-4 border border-white/20 rounded-xl font-semibold text-lg hover:bg-white/5 transition-all duration-200"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Monitor className="w-5 h-5 mr-2 inline" />
                Watch Theatre Mode
              </motion.button>
            </div>
            
            {/* Live Stats */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto">
              {[
                { label: 'Early Adopters', value: stats.totalSignups.toLocaleString(), subtext: 'Reserved installations' },
                { label: 'Last 24h', value: `+${stats.recentSignups}`, subtext: 'New reservations' },
                { label: 'Performance Boost', value: stats.avgProductivity, subtext: 'VS traditional software' },
                { label: 'Deploy Time', value: stats.timeToDeployment, subtext: 'Full OS installation' },
              ].map((stat, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={isHeroInView ? { opacity: 1, y: 0 } : {}}
                  transition={{ delay: 0.5 + index * 0.1, duration: 0.6 }}
                  className="text-center"
                >
                  <div className="text-2xl md:text-3xl font-bold text-blue-400 mb-1">
                    {stat.value}
                  </div>
                  <div className="text-sm text-gray-300 font-medium mb-1">
                    {stat.label}
                  </div>
                  <div className="text-xs text-gray-500">
                    {stat.subtext}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* Revolution Section */}
      <section className="relative py-20 px-4 bg-gradient-to-r from-red-900/20 to-orange-900/20 border-y border-red-500/20">
        <div className="max-w-6xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={isHeroInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-4xl md:text-6xl font-bold mb-8">
              The Revolution Is Here
            </h2>
            
            <div className="grid md:grid-cols-3 gap-8 mb-12">
              <div className="p-6 bg-gradient-to-br from-gray-900/50 to-red-900/20 border border-gray-700 rounded-xl">
                <Building className="w-12 h-12 text-red-400 mb-4 mx-auto" />
                <h3 className="text-xl font-bold mb-3 text-red-400">The Old Way</h3>
                <p className="text-gray-400 text-sm leading-relaxed">
                  Buy software. Install on OS. Patch together workflows. Hire people to manage the chaos. 
                  Pray it all works together.
                </p>
              </div>
              
              <div className="p-6 bg-gradient-to-br from-blue-900/20 to-purple-900/20 border border-blue-500/30 rounded-xl transform scale-105">
                <Cpu className="w-12 h-12 text-blue-400 mb-4 mx-auto" />
                <h3 className="text-xl font-bold mb-3 text-blue-400">The AI OS Way</h3>
                <p className="text-gray-200 text-sm leading-relaxed font-medium">
                  Install one operating system. 19 agents become your business infrastructure. 
                  No software to buy. No integration hell. Just pure business velocity.
                </p>
              </div>
              
              <div className="p-6 bg-gradient-to-br from-gray-900/50 to-gray-800/20 border border-gray-700 rounded-xl">
                <TrendingUp className="w-12 h-12 text-green-400 mb-4 mx-auto" />
                <h3 className="text-xl font-bold mb-3 text-green-400">The Result</h3>
                <p className="text-gray-400 text-sm leading-relaxed">
                  340% productivity increase. 90% cost reduction. Zero vendor management. 
                  Your business runs on AI, not on software.
                </p>
              </div>
            </div>
            
            <div className="p-6 bg-gradient-to-r from-purple-900/20 to-blue-900/20 border border-purple-500/30 rounded-2xl">
              <p className="text-lg text-gray-200 mb-4">
                <strong className="text-white">This isn't evolution. This is replacement.</strong>
              </p>
              <p className="text-gray-400">
                Just like Windows replaced DOS, the AI OS replaces traditional business software. 
                The question isn't if—it's whether you'll be early or late.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Theatre Preview Section */}
      <section className="relative py-20 px-4 bg-gradient-to-r from-slate-950 via-purple-950/50 to-slate-950">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={isHeroInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-6xl font-bold mb-6">
              Theatre Mode
              <span className="text-blue-400 block text-2xl md:text-3xl font-normal mt-2">
                Watch Your AI OS Operating Live
              </span>
            </h2>
            <p className="text-xl text-gray-300 max-w-4xl mx-auto mb-8">
              This isn't a demo. This is your business running at AI speed. 
              Watch 6 intelligent agents collaborate on a $2.4M opportunity - from market intelligence to deal closure.
            </p>
            
            <div className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-red-500/20 to-orange-500/20 border border-red-500/30 rounded-full mb-8">
              <AlertTriangle className="w-5 h-5 mr-3 text-red-400" />
              <span className="text-sm font-medium">
                LIVE: Competitive opportunity identified - agents mobilizing now
              </span>
            </div>
          </motion.div>

          {/* Mini Theatre Preview */}
          <div className="max-w-6xl mx-auto mb-12">
            <div className="bg-gradient-to-br from-gray-900/80 to-black/80 border border-gray-600 rounded-2xl p-6 backdrop-blur-sm">
              {/* Theatre Header */}
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-700">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2">
                    <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                    <span className="text-sm font-medium text-red-400">LIVE OPERATIONS</span>
                  </div>
                  <div className="text-sm text-gray-400">
                    Thread: Competitive Opportunity Analysis
                  </div>
                </div>
                <div className="flex items-center space-x-2 text-xs text-gray-500">
                  <Clock3 className="w-4 h-4" />
                  <span>3 hours of AI collaboration</span>
                </div>
              </div>

              {/* Agent Status Bar */}
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-6">
                {businessAgents.map((agent) => (
                  <div key={agent.id} className="flex items-center space-x-2 p-2 bg-gray-800/50 rounded-lg">
                    <div className={`${agent.color} flex-shrink-0`}>
                      {agent.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium text-white truncate">
                        {agent.name.replace('Agent', '')}
                      </div>
                      <div className={`w-2 h-2 rounded-full ${
                        agent.status === 'active' ? 'bg-green-500' : 
                        agent.status === 'processing' ? 'bg-yellow-500 animate-pulse' : 'bg-gray-500'
                      }`} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Preview Messages */}
              <div className="space-y-3 h-96 overflow-y-auto">
                {theatreConversation.slice(0, 4).map((message, index) => (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.2 }}
                    className={`p-4 rounded-lg border ${getSentimentColor(message.sentiment)}`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <span className={`font-medium text-sm ${getAgentColor(message.agentType)}`}>
                          {message.agentName}
                        </span>
                        {message.isDirectMessage && (
                          <span className="px-2 py-1 bg-blue-500/20 text-blue-400 text-xs rounded">DM</span>
                        )}
                      </div>
                      <span className="text-xs text-gray-500">
                        {formatTimeAgo(message.timestamp)}
                      </span>
                    </div>
                    <p className="text-gray-300 text-sm leading-relaxed mb-2">
                      {message.content.length > 200 ? `${message.content.substring(0, 200)}...` : message.content}
                    </p>
                    {message.actions && message.actions.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {message.actions.map((action, actionIndex) => (
                          <span
                            key={actionIndex}
                            className={`px-2 py-1 text-xs rounded ${
                              action.status === 'completed' ? 'bg-green-500/20 text-green-400' :
                              action.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400' :
                              'bg-red-500/20 text-red-400'
                            }`}
                          >
                            {action.description}
                          </span>
                        ))}
                      </div>
                    )}
                  </motion.div>
                ))}
                
                {/* Continue Preview Indicator */}
                <div className="text-center py-4">
                  <div className="inline-flex items-center space-x-2 text-gray-400">
                    <div className="flex space-x-1">
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse"></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0.2s' }}></div>
                      <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse" style={{ animationDelay: '0.4s' }}></div>
                    </div>
                    <span className="text-sm">+6 more messages in full Theatre</span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 pt-4 border-t border-gray-700 flex flex-col md:flex-row gap-4 justify-between items-center">
                <div className="flex items-center space-x-4 text-sm text-gray-400">
                  <div className="flex items-center space-x-2">
                    <TrendingUpIcon className="w-4 h-4 text-green-400" />
                    <span>Deal Value: $2.4M ARR</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Clock3 className="w-4 h-4 text-blue-400" />
                    <span>Timeline: 21 days</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-purple-400" />
                    <span>6 agents coordinated</span>
                  </div>
                </div>
                <button
                  onClick={toggleTheatre}
                  className="px-8 py-3 bg-gradient-to-r from-purple-600 to-blue-600 rounded-xl font-semibold text-sm hover:scale-105 transition-transform duration-200 shadow-lg shadow-purple-500/25"
                >
                  <Monitor className="w-5 h-5 mr-2 inline" />
                  Watch Full Theatre Experience
                </button>
              </div>
            </div>
          </div>

          {/* Business Impact Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <div className="text-center p-6 bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-xl">
              <div className="text-3xl font-bold text-blue-400 mb-2">3 Hours</div>
              <div className="text-sm text-gray-300 mb-2">Market Intel → Deal Strategy</div>
              <div className="text-xs text-gray-500">vs 3 weeks traditional process</div>
            </div>
            <div className="text-center p-6 bg-gradient-to-br from-green-500/10 to-blue-500/10 border border-green-500/20 rounded-xl">
              <div className="text-3xl font-bold text-green-400 mb-2">$2.4M</div>
              <div className="text-sm text-gray-300 mb-2">Opportunity Identified</div>
              <div className="text-xs text-gray-500">340% of Q4 target captured</div>
            </div>
            <div className="text-center p-6 bg-gradient-to-br from-purple-500/10 to-red-500/10 border border-purple-500/20 rounded-xl">
              <div className="text-3xl font-bold text-purple-400 mb-2">100%</div>
              <div className="text-sm text-gray-300 mb-2">Compliance Verified</div>
              <div className="text-xs text-gray-500">Risk mitigated automatically</div>
            </div>
          </div>
        </div>
      </section>

      {/* OS Components Showcase */}
      <section ref={osRef} className="relative py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={isOSInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-6xl font-bold mb-6">
              19 OS Components
              <span className="text-blue-400 block text-2xl md:text-3xl font-normal mt-2">
                That ARE Your Business Infrastructure
              </span>
            </h2>
            <p className="text-xl text-gray-400 max-w-4xl mx-auto mb-8">
              Not tools that help you work. Not software that automates tasks. 
              These ARE your business operations—running natively on AI infrastructure.
            </p>
            
            <div className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-purple-500/20 to-blue-500/20 border border-purple-500/30 rounded-full">
              <Terminal className="w-5 h-5 mr-3 text-purple-400" />
              <span className="text-sm font-medium">
                Command Centers + Theatre Mode = Complete Business Transparency
              </span>
            </div>
          </motion.div>

          {/* OS Component Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            {['core', 'intelligence', 'interface', 'governance'].map((category) => (
              <div key={category} className="space-y-4">
                <h3 className="text-lg font-semibold text-center mb-4 capitalize">
                  {category === 'core' && '🧠 Core System'}
                  {category === 'intelligence' && '🎯 Intelligence Layer'}
                  {category === 'interface' && '🎭 Command Centers'}
                  {category === 'governance' && '🛡️ Governance Layer'}
                </h3>
                {osComponents.filter(comp => comp.category === category).map((component, index) => (
                  <motion.div
                    key={component.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={isOSInView ? { opacity: 1, x: 0 } : {}}
                    transition={{ delay: 0.3 + index * 0.1, duration: 0.6 }}
                    className={`p-4 rounded-xl border backdrop-blur-sm ${getCategoryColor(component.category)} hover:scale-105 transition-transform duration-200 cursor-pointer group`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-3">
                        <div className="text-white group-hover:scale-110 transition-transform">
                          {component.icon}
                        </div>
                        <span className="font-medium text-sm">
                          {component.name}
                        </span>
                      </div>
                      <div className={`w-2 h-2 rounded-full ${getStatusColor(component.status)}`} />
                    </div>
                    <p className="text-xs text-gray-400 leading-relaxed">
                      {component.description}
                    </p>
                  </motion.div>
                ))}
              </div>
            ))}
          </div>
          
          <div className="text-center">
            <div className="inline-block p-6 bg-gradient-to-r from-blue-900/20 to-purple-900/20 border border-blue-500/30 rounded-2xl">
              <p className="text-lg text-gray-200 mb-2">
                <strong className="text-white">Initiative Command Centers:</strong> Natural language control of your entire business
              </p>
              <p className="text-sm text-gray-400">
                Say "Show me Q4 performance" or "Optimize our supply chain" - your AI OS executes instantly
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Migration Path */}
      <section ref={migrationRef} className="relative py-20 px-4 bg-gradient-to-r from-slate-900/50 to-purple-900/50">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={isMigrationInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8 }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-6xl font-bold mb-6">
              Two Installation Paths
            </h2>
            <p className="text-xl text-gray-400 max-w-3xl mx-auto mb-8">
              Like the transition from DOS to Windows—but for your entire business stack
            </p>
            
            <div className="inline-flex items-center px-4 py-2 bg-red-500/20 border border-red-500/30 rounded-full">
              <Clock className="w-4 h-4 mr-2 text-red-400" />
              <span className="text-sm font-medium text-red-300">
                Early adopters get priority deployment + founder pricing
              </span>
            </div>
          </motion.div>

          <div className="grid md:grid-cols-2 gap-12">
            {/* Fresh Install */}
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={isMigrationInView ? { opacity: 1, x: 0 } : {}}
              transition={{ delay: 0.2, duration: 0.8 }}
              className="p-8 bg-gradient-to-br from-green-500/10 to-blue-500/10 border border-green-500/20 rounded-2xl"
            >
              <div className="mb-6">
                <Rocket className="w-12 h-12 text-green-400 mb-4" />
                <h3 className="text-3xl font-bold mb-4 text-green-400">Fresh Install</h3>
                <p className="text-gray-300 text-lg leading-relaxed">
                  Pure AI-native architecture from day one. Perfect for new ventures or businesses 
                  ready to abandon legacy software completely. Maximum performance, zero constraints.
                </p>
              </div>
              
              <div className="space-y-4">
                {[
                  'Clean AI-native architecture - no legacy baggage',
                  '24-hour full OS deployment',
                  'All 19 components activated immediately',
                  'Maximum 340% performance potential',
                  'Priority founder support & training'
                ].map((feature, index) => (
                  <div key={index} className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
                    <span className="text-gray-300">{feature}</span>
                  </div>
                ))}
              </div>
              
              <div className="mt-6 p-4 bg-green-500/5 border border-green-500/20 rounded-lg">
                <p className="text-sm text-green-300 font-medium">
                  Recommended for: New companies, complete business transformation projects
                </p>
              </div>
            </motion.div>

            {/* Legacy Migration */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={isMigrationInView ? { opacity: 1, x: 0 } : {}}
              transition={{ delay: 0.4, duration: 0.8 }}
              className="p-8 bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-2xl"
            >
              <div className="mb-6">
                <Layers className="w-12 h-12 text-blue-400 mb-4" />
                <h3 className="text-3xl font-bold mb-4 text-blue-400">Legacy Migration</h3>
                <p className="text-gray-300 text-lg leading-relaxed">
                  Seamless transition from existing software stack. Zero-downtime migration path 
                  that gradually replaces your legacy infrastructure with AI OS components.
                </p>
              </div>
              
              <div className="space-y-4">
                {[
                  'Zero-downtime phased migration',
                  'Gradual replacement of legacy systems',
                  'Complete data preservation & transfer',
                  'Dedicated migration team support',
                  'Custom integration for existing workflows'
                ].map((feature, index) => (
                  <div key={index} className="flex items-center space-x-3">
                    <CheckCircle className="w-5 h-5 text-blue-400 flex-shrink-0" />
                    <span className="text-gray-300">{feature}</span>
                  </div>
                ))}
              </div>
              
              <div className="mt-6 p-4 bg-blue-500/5 border border-blue-500/20 rounded-lg">
                <p className="text-sm text-blue-300 font-medium">
                  Recommended for: Established companies with existing software investments
                </p>
              </div>
            </motion.div>
          </div>
          
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={isMigrationInView ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: 0.6, duration: 0.8 }}
            className="mt-12 text-center"
          >
            <div className="p-8 bg-gradient-to-r from-purple-900/20 to-blue-900/20 border border-purple-500/30 rounded-2xl">
              <h4 className="text-2xl font-bold mb-4 text-purple-400">
                Why Early Adoption Matters
              </h4>
              <p className="text-gray-300 text-lg mb-4">
                The first 100 installations get founder pricing, priority support, and direct input 
                on OS development. After that, it's enterprise pricing only.
              </p>
              <p className="text-sm text-gray-400">
                This isn't a software launch. This is infrastructure deployment. Limited capacity, unlimited potential.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Full-Screen Theatre Experience */}
      <AnimatePresence>
        {showTheatre && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black z-50 overflow-hidden"
          >
            {/* Theatre Header */}
            <div className="relative z-10 bg-gradient-to-r from-gray-900 to-black border-b border-gray-700 p-4">
              <div className="max-w-7xl mx-auto flex items-center justify-between">
                <div className="flex items-center space-x-6">
                  <div className="flex items-center space-x-3">
                    <div className="w-4 h-4 bg-red-500 rounded-full animate-pulse"></div>
                    <span className="font-bold text-red-400">LIVE THEATRE MODE</span>
                  </div>
                  <div className="text-gray-400">
                    NovaGent AI OS - Business Operation: Competitive Opportunity
                  </div>
                </div>
                
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-2 text-sm text-gray-400">
                    <Clock3 className="w-4 h-4" />
                    <span>{visibleMessages.length}/{theatreConversation.length} messages</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <label className="text-sm text-gray-400">Speed:</label>
                    <select 
                      value={theatreSpeed}
                      onChange={(e) => setTheatreSpeed(Number(e.target.value))}
                      className="bg-gray-800 border border-gray-600 rounded px-2 py-1 text-sm text-white"
                    >
                      <option value={0.5}>0.5x</option>
                      <option value={1}>1x</option>
                      <option value={2}>2x</option>
                      <option value={3}>3x</option>
                    </select>
                  </div>
                  <button
                    onClick={() => {
                      setTheatreRunning(!theatreRunning);
                      if (!theatreRunning && currentMessageIndex >= theatreConversation.length) {
                        setCurrentMessageIndex(0);
                        setVisibleMessages([]);
                      }
                    }}
                    className="px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg font-semibold hover:scale-105 transition-transform"
                  >
                    {theatreRunning ? (
                      <>
                        <Pause className="w-4 h-4 mr-2 inline" />
                        Pause
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 mr-2 inline" />
                        {currentMessageIndex >= theatreConversation.length ? 'Replay' : 'Start'}
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => setShowTheatre(false)}
                    className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex h-[calc(100vh-80px)]">
              {/* Left Sidebar - Agent Status */}
              <div className="w-80 bg-gradient-to-b from-gray-900 to-black border-r border-gray-700 p-6 overflow-y-auto">
                <h3 className="text-lg font-bold mb-4 text-white">Business Agents</h3>
                <div className="space-y-4">
                  {businessAgents.map((agent) => {
                    const isActiveInConversation = visibleMessages.some(m => m.agentId === agent.id);
                    return (
                      <motion.div
                        key={agent.id}
                        className={`p-4 rounded-lg border transition-all duration-300 ${
                          isActiveInConversation 
                            ? 'border-blue-500/50 bg-blue-500/10 scale-105' 
                            : 'border-gray-700 bg-gray-800/50'
                        }`}
                        animate={isActiveInConversation ? { scale: [1, 1.02, 1] } : {}}
                        transition={{ duration: 0.3 }}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <div className={`${agent.color} ${isActiveInConversation ? 'animate-pulse' : ''}`}>
                              {agent.icon}
                            </div>
                            <div>
                              <div className="font-medium text-white text-sm">{agent.name}</div>
                              <div className={`w-2 h-2 rounded-full mt-1 ${
                                agent.status === 'active' ? 'bg-green-500' : 
                                agent.status === 'processing' ? 'bg-yellow-500 animate-pulse' : 'bg-gray-500'
                              }`} />
                            </div>
                          </div>
                        </div>
                        <div className="text-xs text-gray-400 mb-2">{agent.currentTask}</div>
                        <div className="grid grid-cols-3 gap-2 text-xs">
                          <div>
                            <div className="text-gray-500">Tasks</div>
                            <div className="text-blue-400 font-medium">{agent.metrics.tasksCompleted}</div>
                          </div>
                          <div>
                            <div className="text-gray-500">Accuracy</div>
                            <div className="text-green-400 font-medium">{agent.metrics.accuracy}%</div>
                          </div>
                          <div>
                            <div className="text-gray-500">Speed</div>
                            <div className="text-purple-400 font-medium">{agent.metrics.speed}</div>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                {/* Human Participation Panel */}
                <div className="mt-8">
                  <h4 className="text-md font-bold mb-4 text-white">Human Participation</h4>
                  <div className="p-4 bg-gradient-to-r from-blue-900/20 to-purple-900/20 border border-blue-500/30 rounded-lg">
                    <div className="flex items-center space-x-2 mb-3">
                      <Users className="w-5 h-5 text-white" />
                      <span className="text-white font-medium">You can join anytime</span>
                    </div>
                    <div className="text-xs text-gray-400 mb-3">
                      Broadcast to all agents, direct message specific agents, or override decisions
                    </div>
                    <div className="flex space-x-2">
                      <button 
                        onClick={() => setHumanJoined(!humanJoined)}
                        className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                          humanJoined 
                            ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                            : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                        }`}
                      >
                        {humanJoined ? 'Joined' : 'Join'}
                      </button>
                      {humanJoined && (
                        <button className="px-3 py-1 bg-blue-500/20 text-blue-400 border border-blue-500/30 rounded text-xs font-medium">
                          Broadcast
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Main Theatre - Conversation Stream */}
              <div className="flex-1 bg-gradient-to-br from-slate-950 to-black overflow-hidden relative">
                <div className="absolute inset-0 bg-grid-white/[0.02] bg-grid" />
                <div className="relative z-10 h-full flex flex-col">
                  {/* Conversation Header */}
                  <div className="p-6 border-b border-gray-700">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-2xl font-bold text-white mb-2">
                          Thread: Competitive Opportunity Analysis
                        </h2>
                        <div className="flex items-center space-x-6 text-sm text-gray-400">
                          <div className="flex items-center space-x-2">
                            <TrendingUpIcon className="w-4 h-4 text-green-400" />
                            <span>Deal Value: <strong className="text-green-400">$2.4M ARR</strong></span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Clock3 className="w-4 h-4 text-blue-400" />
                            <span>Duration: <strong className="text-blue-400">3 hours</strong></span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <CheckCircle2 className="w-4 h-4 text-purple-400" />
                            <span>Agents: <strong className="text-purple-400">6 coordinated</strong></span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Messages */}
                  <div className="flex-1 p-6 overflow-y-auto">
                    <div className="space-y-6 max-w-4xl">
                      <AnimatePresence mode="popLayout">
                        {visibleMessages.map((message) => (
                          <motion.div
                            key={message.id}
                            initial={{ opacity: 0, y: 20, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ duration: 0.5, ease: "easeOut" }}
                            className={`p-6 rounded-xl border backdrop-blur-sm ${getSentimentColor(message.sentiment)} ${
                              message.agentType === 'human' ? 'ml-8 border-l-4 border-l-white' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between mb-4">
                              <div className="flex items-center space-x-3">
                                <div className={`${getAgentColor(message.agentType)} p-2 rounded-lg bg-gray-800/50`}>
                                  {businessAgents.find(a => a.id === message.agentId)?.icon}
                                </div>
                                <div>
                                  <span className={`font-bold text-lg ${getAgentColor(message.agentType)}`}>
                                    {message.agentName}
                                  </span>
                                  {message.isDirectMessage && (
                                    <span className="ml-2 px-2 py-1 bg-blue-500/20 text-blue-400 text-xs rounded">
                                      DIRECT MESSAGE
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="text-sm text-gray-500">
                                {formatTimeAgo(message.timestamp)}
                              </div>
                            </div>
                            
                            <div className="text-gray-200 leading-relaxed mb-4 text-lg">
                              {message.content.split('@').map((part, i) => {
                                if (i === 0) return part;
                                const match = part.match(/^(\w+)/);
                                if (match) {
                                  const agentName = match[1];
                                  const rest = part.substring(agentName.length);
                                  return (
                                    <span key={i}>
                                      <span className="bg-blue-500/20 text-blue-400 px-1 rounded">@{agentName}</span>
                                      {rest}
                                    </span>
                                  );
                                }
                                return part;
                              })}
                            </div>
                            
                            {message.actions && message.actions.length > 0 && (
                              <div className="flex flex-wrap gap-3">
                                {message.actions.map((action, actionIndex) => (
                                  <motion.div
                                    key={actionIndex}
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ delay: actionIndex * 0.1 }}
                                    className={`px-3 py-2 text-sm rounded-lg font-medium ${
                                      action.status === 'completed' ? 'bg-green-500/20 text-green-400 border border-green-500/30' :
                                      action.status === 'pending' ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 animate-pulse' :
                                      'bg-red-500/20 text-red-400 border border-red-500/30'
                                    }`}
                                  >
                                    {action.description}
                                  </motion.div>
                                ))}
                              </div>
                            )}
                          </motion.div>
                        ))}
                      </AnimatePresence>
                      
                      {/* Typing Indicator */}
                      {theatreRunning && currentMessageIndex < theatreConversation.length && (
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="flex items-center space-x-3 p-4 text-gray-400"
                        >
                          <div className="flex space-x-1">
                            <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
                            <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                            <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                          </div>
                          <span>AI agents processing...</span>
                        </motion.div>
                      )}
                      
                      {/* Completion Message */}
                      {currentMessageIndex >= theatreConversation.length && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="text-center p-8 bg-gradient-to-r from-green-500/10 to-blue-500/10 border border-green-500/30 rounded-xl"
                        >
                          <CheckCircle2 className="w-12 h-12 text-green-400 mx-auto mb-4" />
                          <h3 className="text-xl font-bold text-green-400 mb-2">Mission Complete</h3>
                          <p className="text-gray-300 mb-4">
                            $2.4M opportunity identified, analyzed, and readied for execution in 3 hours.
                          </p>
                          <p className="text-sm text-gray-400">
                            This is your business operating at AI speed.
                          </p>
                        </motion.div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Action Bar */}
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-r from-gray-900 to-black border-t border-gray-700 p-4">
              <div className="max-w-7xl mx-auto flex items-center justify-between">
                <div className="flex items-center space-x-6 text-sm text-gray-400">
                  <div>
                    This is <strong className="text-white">real AI OS operation</strong> - not a simulation
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <button
                    onClick={() => waitlistRef.current?.scrollIntoView({ behavior: 'smooth' })}
                    className="px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg font-semibold hover:scale-105 transition-transform"
                  >
                    Install Your AI OS
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Waitlist Section */}
      <section ref={waitlistRef} className="relative py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={isWaitlistInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8 }}
          >
            {!isSubmitted ? (
              <div>
                <div className="mb-8">
                  <div className="inline-flex items-center px-4 py-2 bg-red-500/20 border border-red-500/30 rounded-full mb-6">
                    <Clock className="w-4 h-4 mr-2 text-red-400" />
                    <span className="text-sm font-medium">Limited Early Access - First 100 Installations Only</span>
                  </div>
                </div>
                
                <h2 className="text-4xl md:text-6xl font-bold mb-6">
                  Reserve Your AI OS Installation
                </h2>
                <div className="mb-8">
                  <p className="text-xl text-gray-300 mb-4 max-w-3xl mx-auto">
                    Stop buying software. Install the operating system your business will run on.
                  </p>
                  <p className="text-lg text-gray-400 max-w-2xl mx-auto">
                    Early adopters get founder pricing, priority deployment, and direct influence on OS development.
                  </p>
                </div>

                {!showProgressiveForm ? (
                  <form onSubmit={handleEmailSubmit} className="max-w-lg mx-auto">
                    <div className="flex flex-col md:flex-row gap-4">
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="Enter your email for early access"
                        className="flex-1 px-6 py-4 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 transition-colors"
                        required
                      />
                      <button
                        type="submit"
                        className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl font-semibold hover:scale-105 transition-transform duration-200"
                      >
                        Reserve Installation
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleProgressiveSubmit} className="max-w-lg mx-auto space-y-6">
                    <div className="text-left">
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Company Name
                      </label>
                      <input
                        type="text"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 transition-colors"
                        placeholder="Your company name"
                      />
                    </div>
                    
                    <div className="text-left">
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Role
                      </label>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white focus:outline-none focus:border-blue-500 transition-colors"
                      >
                        <option value="" className="bg-gray-900">Select your role</option>
                        <option value="founder" className="bg-gray-900">Founder/CEO</option>
                        <option value="cto" className="bg-gray-900">CTO/Technical Leader</option>
                        <option value="operations" className="bg-gray-900">Head of Operations</option>
                        <option value="other" className="bg-gray-900">Other Executive</option>
                      </select>
                    </div>
                    
                    <div className="text-left">
                      <label className="block text-sm font-medium text-gray-300 mb-2">
                        Primary Business Challenge
                      </label>
                      <textarea
                        value={currentChallenge}
                        onChange={(e) => setCurrentChallenge(e.target.value)}
                        className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 transition-colors resize-none"
                        rows={3}
                        placeholder="What's the biggest operational bottleneck your AI OS needs to solve?"
                      />
                    </div>
                    
                    <button
                      type="submit"
                      className="w-full px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl font-semibold hover:scale-105 transition-transform duration-200"
                    >
                      Lock In My AI OS Installation
                    </button>
                  </form>
                )}

                <div className="mt-12">
                  <p className="text-gray-500 text-sm mb-4">
                    Exclusive early access • Zero spam • Revolutionary business infrastructure
                  </p>
                  <div className="flex justify-center items-center space-x-8 text-sm text-gray-400">
                    <div className="flex items-center space-x-2">
                      <Shield className="w-4 h-4" />
                      <span>Enterprise Security</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Zap className="w-4 h-4" />
                      <span>24hr Deploy</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Trophy className="w-4 h-4" />
                      <span>Founder Priority</span>
                    </div>
                  </div>
                  
                  <div className="mt-8 p-4 bg-purple-900/20 border border-purple-500/30 rounded-lg">
                    <p className="text-sm text-purple-300">
                      <strong>Installation Queue:</strong> First 100 get founder pricing ($2,997/mo vs future $9,997/mo enterprise rate)
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.5 }}
                className="text-center"
              >
                <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-r from-green-400 to-blue-500 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-10 h-10 text-white" />
                </div>
                <h3 className="text-3xl font-bold mb-4">AI OS Installation Reserved</h3>
                <p className="text-xl text-gray-400 mb-6">
                  You're in the deployment queue. Our OS architects will contact you with installation details.
                </p>
                <div className="p-6 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/20 rounded-xl">
                  <p className="text-sm text-gray-300 mb-3">
                    <strong className="text-white">Next Steps:</strong>
                  </p>
                  <ul className="text-sm text-gray-400 text-left space-y-1">
                    <li>• Technical requirements assessment call (within 48hrs)</li>
                    <li>• Custom OS configuration planning</li>
                    <li>• 24-hour deployment scheduling</li>
                    <li>• Founder onboarding & training session</li>
                  </ul>
                </div>
              </motion.div>
            )}
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative py-12 px-4 border-t border-gray-800">
        <div className="max-w-7xl mx-auto text-center">
          <div className="mb-8">
            <h3 className="text-2xl font-bold mb-2">NovaGent</h3>
            <p className="text-gray-400">The AI-Native Business Operating System</p>
          </div>
          
          <div className="text-sm text-gray-500">
            <p>© 2024 NovaGent. Replacing legacy software with AI infrastructure.</p>
            <p className="mt-2">
              This isn't automation. This isn't AI assistance. This is the operating system your business runs on.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default WaitlistLanding;