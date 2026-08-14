import { useState, useCallback, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import {
  FileText, Download, Sparkles, AlertCircle, CheckCircle, XCircle,
  ChevronDown, ChevronUp, TrendingUp, Brain, Shield, Target,
  Eye, BookOpen, Zap, Award, Star, ArrowRight, RotateCcw,
  Plus, Minus, Edit3, BarChart2, FileDown, Layers,
} from 'lucide-react';
import PageHeader from '../../components/common/PageHeader';
import Card from '../../components/common/Card';
import Button from '../../components/common/Button';
import FileUpload from '../../components/common/FileUpload';
import Badge from '../../components/common/Badge';
import LoadingSkeleton from '../../components/feedback/LoadingSkeleton';
import * as cvApi from '../../api/cv';
import { extractObject } from '../../utils/extract';

// ── Helpers ──────────────────────────────────────────────────────────────────

const scoreColor = (s) => {
  if (s >= 80) return { text: 'text-emerald-400', bg: 'bg-emerald-500', ring: 'ring-emerald-500/30', label: 'Excellent' };
  if (s >= 60) return { text: 'text-amber-400',   bg: 'bg-amber-500',   ring: 'ring-amber-500/30',   label: 'Good' };
  return            { text: 'text-rose-400',    bg: 'bg-rose-500',    ring: 'ring-rose-500/30',    label: 'Needs Work' };
};

const priorityConfig = {
  high:   { icon: AlertCircle, color: 'text-rose-400',    bg: 'bg-rose-500/10',   border: 'border-rose-500/30' },
  medium: { icon: TrendingUp,  color: 'text-amber-400',   bg: 'bg-amber-500/10',  border: 'border-amber-500/30' },
  low:    { icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' },
};

const changeConfig = {
  added:    { label: 'Added',    color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', icon: Plus },
  modified: { label: 'Improved', color: 'text-amber-400',   bg: 'bg-amber-500/10',   border: 'border-amber-500/30',  icon: Edit3 },
  removed:  { label: 'Removed',  color: 'text-rose-400',    bg: 'bg-rose-500/10',    border: 'border-rose-500/30',   icon: Minus },
};

// ── Sub-components ────────────────────────────────────────────────────────────

function ScoreRing({ score, label, size = 'md', showImproved, improvedScore }) {
  const { text, bg, ring } = scoreColor(score);
  const dim = size === 'lg' ? 120 : size === 'sm' ? 68 : 88;
  const stroke = size === 'lg' ? 8 : 5;
  const r = (dim - stroke * 2) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  const impOffset = showImproved ? circ - ((improvedScore || score) / 100) * circ : null;

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: dim, height: dim }}>
        <svg width={dim} height={dim} className="rotate-[-90deg]">
          <circle cx={dim / 2} cy={dim / 2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={stroke} />
          {showImproved && impOffset !== null && (
            <circle
              cx={dim / 2} cy={dim / 2} r={r} fill="none"
              stroke="rgba(52,211,153,0.2)" strokeWidth={stroke}
              strokeDasharray={circ} strokeDashoffset={impOffset}
              strokeLinecap="round" className="transition-all duration-700"
            />
          )}
          <circle
            cx={dim / 2} cy={dim / 2} r={r} fill="none"
            stroke="currentColor" strokeWidth={stroke}
            strokeDasharray={circ} strokeDashoffset={offset}
            strokeLinecap="round"
            className={`${text} transition-all duration-700`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`font-bold ${size === 'lg' ? 'text-3xl' : size === 'sm' ? 'text-lg' : 'text-2xl'} ${text}`}>
            {Math.round(score)}
          </span>
          {size === 'lg' && (
            <span className="text-xs text-white/50 mt-0.5">/100</span>
          )}
        </div>
      </div>
      {label && (
        <span className={`text-xs font-medium text-center ${size === 'sm' ? 'text-white/50' : 'text-white/60'}`}>
          {label}
        </span>
      )}
      {showImproved && improvedScore && (
        <span className="text-xs text-emerald-400 font-semibold">
          → {Math.round(improvedScore)}
        </span>
      )}
    </div>
  );
}

function ScoreBar({ label, value, showImproved, improvedValue }) {
  const { text, bg } = scoreColor(value);
  const { text: iText, bg: iBg } = scoreColor(improvedValue || value);
  return (
    <div className="group">
      <div className="flex justify-between items-center mb-1.5">
        <span className="text-sm text-white/60">{label}</span>
        <div className="flex items-center gap-2">
          <span className={`text-sm font-bold ${text}`}>{Math.round(value)}</span>
          {showImproved && improvedValue && improvedValue > value && (
            <span className={`text-xs font-semibold ${iText}`}>→ {Math.round(improvedValue)}</span>
          )}
        </div>
      </div>
      <div className="h-2 rounded-full bg-white/5 overflow-hidden">
        <div
          className={`h-full rounded-full ${bg} transition-all duration-700 ease-out`}
          style={{ width: `${value}%` }}
        />
        {showImproved && improvedValue && (
          <div
            className={`h-full rounded-full ${iBg} opacity-30 -mt-2 transition-all duration-700`}
            style={{ width: `${improvedValue}%` }}
          />
        )}
      </div>
    </div>
  );
}

function SkillTag({ skill, variant = 'matched' }) {
  const styles = {
    matched:  'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    missing:  'bg-rose-500/15 text-rose-300 border-rose-500/30',
    added:    'bg-blue-500/15 text-blue-300 border-blue-500/30',
  };
  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${styles[variant]}`}>
      {skill}
    </span>
  );
}

function ComparisonCard({ change }) {
  const cfg = changeConfig[change.change_type] || changeConfig.modified;
  const Icon = cfg.icon;
  return (
    <div className={`rounded-xl border p-3 ${cfg.bg} ${cfg.border}`}>
      <div className="flex items-center gap-2 mb-2">
        <Icon className={`w-3.5 h-3.5 ${cfg.color}`} />
        <span className={`text-xs font-bold uppercase tracking-wide ${cfg.color}`}>{cfg.label}</span>
        <span className="text-xs text-white/40 ml-auto">{change.section}</span>
      </div>
      {change.original && (
        <div className="text-xs text-white/40 line-through mb-1 bg-white/5 rounded p-1.5">
          {change.original.length > 120 ? change.original.slice(0, 120) + '…' : change.original}
        </div>
      )}
      {change.improved && (
        <div className={`text-xs ${cfg.color} bg-white/5 rounded p-1.5`}>
          {change.improved.length > 150 ? change.improved.slice(0, 150) + '…' : change.improved}
        </div>
      )}
    </div>
  );
}

function ImprovementCard({ improvement, index }) {
  const [open, setOpen] = useState(false);
  const cfg = priorityConfig[improvement.priority] || priorityConfig.low;
  const Icon = cfg.icon;
  return (
    <div className={`rounded-xl border ${cfg.border} ${cfg.bg} overflow-hidden`}>
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 p-3.5 text-left hover:bg-white/5 transition-colors"
        id={`improvement-${index}`}
        aria-expanded={open}
      >
        <Icon className={`w-4 h-4 shrink-0 ${cfg.color}`} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-white">{improvement.category}</span>
            <span className={`text-xs px-1.5 py-0.5 rounded-full border ${cfg.color} ${cfg.border} font-medium uppercase tracking-wide`}>
              {improvement.priority}
            </span>
          </div>
          <p className="text-xs text-white/50 truncate mt-0.5">{improvement.issue}</p>
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-white/30" /> : <ChevronDown className="w-4 h-4 text-white/30" />}
      </button>
      {open && (
        <div className="px-3.5 pb-3.5 border-t border-white/5 pt-3">
          <p className="text-sm text-white/70 leading-relaxed">{improvement.suggestion}</p>
        </div>
      )}
    </div>
  );
}

function GrammarIssueRow({ issue, index }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 p-3 text-left hover:bg-white/5 transition-colors"
        id={`grammar-${index}`}
      >
        <AlertCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
        <span className="text-sm text-white/70 flex-1 truncate">{issue.message}</span>
        {open ? <ChevronUp className="w-3.5 h-3.5 text-white/30" /> : <ChevronDown className="w-3.5 h-3.5 text-white/30" />}
      </button>
      {open && (
        <div className="px-3 pb-3 pt-2 border-t border-white/5 space-y-2">
          {issue.context && (
            <p className="text-xs font-mono bg-white/5 p-2 rounded text-white/60">{issue.context}</p>
          )}
          {issue.suggestions?.length > 0 && (
            <div className="flex flex-wrap gap-1">
              <span className="text-xs text-white/40">Suggestions:</span>
              {issue.suggestions.map((s, i) => (
                <span key={i} className="text-xs bg-emerald-500/15 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30">
                  {s}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Upload Zone ───────────────────────────────────────────────────────────────

function UploadZone({ onAnalyzed, isLoading }) {
  const [targetRole, setTargetRole] = useState('Software Engineer');
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef(null);

  const ROLES = [
    'Software Engineer', 'Frontend Developer', 'Backend Developer',
    'Full Stack Developer', 'Data Scientist', 'ML Engineer',
    'DevOps Engineer', 'Product Manager', 'Project Manager',
  ];

  const handleFile = useCallback((file) => {
    if (!file) return;
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['pdf', 'doc', 'docx'].includes(ext)) {
      toast.error('Upload a PDF or DOCX file.');
      return;
    }
    onAnalyzed(file, targetRole);
  }, [onAnalyzed, targetRole]);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    handleFile(file);
  };

  return (
    <div className="space-y-5">
      {/* Role Selector */}
      <div>
        <label className="block text-sm font-medium text-white/70 mb-2">Target Role</label>
        <select
          value={targetRole}
          onChange={(e) => setTargetRole(e.target.value)}
          className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 appearance-none cursor-pointer"
          id="cv-target-role-select"
        >
          {ROLES.map((r) => (
            <option key={r} value={r} className="bg-gray-900 text-white">{r}</option>
          ))}
        </select>
      </div>

      {/* Drop Zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => !isLoading && fileRef.current?.click()}
        id="cv-upload-dropzone"
        className={`
          relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer
          transition-all duration-300
          ${dragOver
            ? 'border-indigo-400 bg-indigo-500/10 scale-[1.01]'
            : 'border-white/15 bg-white/3 hover:border-indigo-500/50 hover:bg-indigo-500/5'
          }
          ${isLoading ? 'pointer-events-none opacity-60' : ''}
        `}
      >
        <input
          ref={fileRef}
          type="file"
          accept=".pdf,.doc,.docx"
          className="hidden"
          onChange={(e) => handleFile(e.target.files?.[0])}
        />
        {isLoading ? (
          <div className="space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-indigo-500/20 flex items-center justify-center">
              <Brain className="w-7 h-7 text-indigo-400 animate-pulse" />
            </div>
            <div>
              <p className="text-lg font-semibold text-white">AI Engine Analyzing…</p>
              <p className="text-sm text-white/40 mt-1">Extracting structure, scoring ATS, checking grammar…</p>
            </div>
            <div className="flex justify-center gap-1">
              {[0, 0.15, 0.3].map((d) => (
                <div key={d} className="w-2 h-2 rounded-full bg-indigo-400 animate-bounce" style={{ animationDelay: `${d}s` }} />
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center">
              <FileText className="w-8 h-8 text-indigo-400" />
            </div>
            <div>
              <p className="text-lg font-semibold text-white">Drop your CV here</p>
              <p className="text-sm text-white/40 mt-1">PDF or DOCX · Max 10 MB</p>
            </div>
            <button
              id="cv-browse-button"
              className="inline-flex items-center gap-2 px-5 py-2 bg-indigo-600/80 hover:bg-indigo-600 text-white text-sm font-medium rounded-xl transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              Browse & Analyze
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Results Dashboard ─────────────────────────────────────────────────────────

function ResultsDashboard({ analysis, filename, targetRole, onReset, onDownloadPdf, isPdfLoading }) {
  const [activeTab, setActiveTab] = useState('overview');
  const [template, setTemplate] = useState('modern');

  const {
    overall_score = 0, ats_score = 0, improved_ats_score = 0,
    grammar_score = 0, formatting_score = 0, keyword_score = 0,
    readability_score = 0, action_verb_score = 0,
    matched_keywords = [], missing_keywords = [], skills = [],
    grammar_issues = [], improvements = [], comparison = [],
    original_structured = {}, improved_structured = {},
    action_verb_analysis = {},
  } = analysis;

  const scoreCards = [
    { label: 'ATS Score',       value: ats_score,        improved: improved_ats_score, icon: Shield },
    { label: 'Keywords',        value: keyword_score,    icon: Target },
    { label: 'Grammar',         value: grammar_score,    icon: BookOpen },
    { label: 'Readability',     value: readability_score, icon: Eye },
    { label: 'Formatting',      value: formatting_score, icon: Layers },
    { label: 'Action Verbs',    value: action_verb_score, icon: Zap },
  ];

  const tabs = [
    { id: 'overview',    label: 'Overview',    icon: BarChart2 },
    { id: 'keywords',    label: 'Keywords',    icon: Target },
    { id: 'grammar',     label: 'Grammar',     icon: BookOpen, badge: grammar_issues.length || null },
    { id: 'improvements',label: 'Improvements', icon: TrendingUp, badge: improvements.length || null },
    { id: 'comparison',  label: 'Side-by-Side', icon: Layers },
    { id: 'download',    label: 'Download PDF', icon: FileDown },
  ];

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-500/20 flex items-center justify-center">
            <FileText className="w-4.5 h-4.5 text-indigo-400" />
          </div>
          <div>
            <p className="font-semibold text-white text-sm">{filename}</p>
            <p className="text-xs text-white/40">{targetRole} · Analysis complete</p>
          </div>
        </div>
        <button
          id="cv-reset-button"
          onClick={onReset}
          className="flex items-center gap-1.5 text-xs text-white/40 hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-white/5"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          New CV
        </button>
      </div>

      {/* Hero Score Row */}
      <Card padding="lg" className="bg-gradient-to-br from-indigo-900/30 via-purple-900/20 to-transparent border-indigo-500/20">
        <div className="flex flex-wrap items-center gap-8 justify-center">
          <div className="text-center">
            <p className="text-xs font-medium text-white/40 uppercase tracking-widest mb-3">Overall Score</p>
            <ScoreRing score={overall_score} size="lg" />
            <p className={`text-sm font-semibold mt-2 ${scoreColor(overall_score).text}`}>
              {scoreColor(overall_score).label}
            </p>
          </div>
          <div className="flex-1 min-w-64 grid grid-cols-3 gap-5">
            {scoreCards.map(({ label, value, improved, icon: Icon }) => (
              <div key={label} className="flex flex-col items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center">
                  <Icon className="w-4 h-4 text-white/50" />
                </div>
                <ScoreRing
                  score={value}
                  size="sm"
                  showImproved={!!improved}
                  improvedScore={improved}
                />
                <span className="text-xs text-white/40 text-center">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex gap-1 bg-white/3 p-1 rounded-xl border border-white/5 overflow-x-auto">
        {tabs.map(({ id, label, icon: Icon, badge }) => (
          <button
            key={id}
            id={`cv-tab-${id}`}
            onClick={() => setActiveTab(id)}
            className={`
              flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all
              ${activeTab === id
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20'
                : 'text-white/50 hover:text-white hover:bg-white/5'}
            `}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
            {badge ? (
              <span className="ml-0.5 bg-rose-500 text-white text-xs px-1.5 py-0.5 rounded-full min-w-[18px] text-center leading-none">
                {badge}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {/* ─── Tab: Overview ─────────────────────────────────────────────── */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <Card padding="lg">
            <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-indigo-400" />
              Score Breakdown
            </h3>
            <div className="space-y-3">
              {scoreCards.map(({ label, value, improved }) => (
                <ScoreBar
                  key={label}
                  label={label}
                  value={value}
                  showImproved={!!improved}
                  improvedValue={improved}
                />
              ))}
            </div>
          </Card>

          {skills.length > 0 && (
            <Card padding="md">
              <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                <Star className="w-4 h-4 text-indigo-400" />
                Detected Skills
              </h3>
              <div className="flex flex-wrap gap-2">
                {skills.map((s) => <SkillTag key={s} skill={s} variant="matched" />)}
              </div>
            </Card>
          )}

          {action_verb_analysis.found?.length > 0 && (
            <Card padding="md">
              <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                Action Verbs Found ({action_verb_analysis.found.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {action_verb_analysis.found.map((v) => (
                  <span key={v} className="px-2.5 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs rounded-full">{v}</span>
                ))}
              </div>
              {action_verb_analysis.missing_count > 0 && (
                <p className="text-xs text-white/40 mt-3">
                  {action_verb_analysis.missing_count} target action verb{action_verb_analysis.missing_count > 1 ? 's' : ''} not found.
                </p>
              )}
            </Card>
          )}
        </div>
      )}

      {/* ─── Tab: Keywords ─────────────────────────────────────────────── */}
      {activeTab === 'keywords' && (
        <div className="space-y-4">
          {matched_keywords.length > 0 && (
            <Card padding="md">
              <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-2">
                <CheckCircle className="w-4 h-4" />
                Matched Keywords ({matched_keywords.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {matched_keywords.map((k) => <SkillTag key={k} skill={k} variant="matched" />)}
              </div>
            </Card>
          )}
          {missing_keywords.length > 0 && (
            <Card padding="md">
              <h3 className="text-sm font-semibold text-rose-400 mb-3 flex items-center gap-2">
                <XCircle className="w-4 h-4" />
                Missing Keywords ({missing_keywords.length})
              </h3>
              <p className="text-xs text-white/40 mb-3">
                Add these to your CV to boost your ATS score for <strong className="text-white/60">{targetRole}</strong>.
              </p>
              <div className="flex flex-wrap gap-2">
                {missing_keywords.map((k) => <SkillTag key={k} skill={k} variant="missing" />)}
              </div>
            </Card>
          )}
          {improved_structured?.skills?.length > 0 && (
            <Card padding="md">
              <h3 className="text-sm font-semibold text-blue-400 mb-3 flex items-center gap-2">
                <Plus className="w-4 h-4" />
                AI-Added to Improved CV
              </h3>
              <div className="flex flex-wrap gap-2">
                {improved_structured.skills
                  .filter((s) => !(original_structured?.skills || []).includes(s))
                  .map((s) => <SkillTag key={s} skill={s} variant="added" />)
                }
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ─── Tab: Grammar ──────────────────────────────────────────────── */}
      {activeTab === 'grammar' && (
        <div className="space-y-3">
          {grammar_issues.length === 0 ? (
            <Card padding="lg">
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 flex items-center justify-center">
                  <CheckCircle className="w-7 h-7 text-emerald-400" />
                </div>
                <p className="text-lg font-semibold text-white">No Grammar Issues!</p>
                <p className="text-sm text-white/40">Your CV writing quality is excellent.</p>
              </div>
            </Card>
          ) : (
            <>
              <div className="flex items-center gap-2 text-amber-400 text-sm font-medium">
                <AlertCircle className="w-4 h-4" />
                {grammar_issues.length} issue{grammar_issues.length > 1 ? 's' : ''} found
              </div>
              {grammar_issues.map((issue, i) => (
                <GrammarIssueRow key={i} issue={issue} index={i} />
              ))}
            </>
          )}
        </div>
      )}

      {/* ─── Tab: Improvements ─────────────────────────────────────────── */}
      {activeTab === 'improvements' && (
        <div className="space-y-3">
          {improvements.length === 0 ? (
            <Card padding="lg">
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 flex items-center justify-center">
                  <Award className="w-7 h-7 text-emerald-400" />
                </div>
                <p className="text-lg font-semibold text-white">CV is Well-Optimized!</p>
              </div>
            </Card>
          ) : (
            improvements.map((imp, i) => <ImprovementCard key={i} improvement={imp} index={i} />)
          )}
        </div>
      )}

      {/* ─── Tab: Side-by-Side Comparison ──────────────────────────────── */}
      {activeTab === 'comparison' && (
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3 text-xs text-center">
            {Object.entries(changeConfig).map(([type, cfg]) => {
              const count = comparison.filter((c) => c.change_type === type).length;
              return (
                <div key={type} className={`p-3 rounded-xl border ${cfg.border} ${cfg.bg}`}>
                  <p className={`text-xl font-bold ${cfg.color}`}>{count}</p>
                  <p className="text-white/50 mt-1">{cfg.label}</p>
                </div>
              );
            })}
          </div>

          {comparison.length === 0 ? (
            <Card padding="md">
              <p className="text-sm text-white/40 text-center py-4">No structural changes detected.</p>
            </Card>
          ) : (
            <div className="space-y-3">
              {comparison.map((change, i) => <ComparisonCard key={i} change={change} />)}
            </div>
          )}

          {/* Summary side-by-side */}
          {original_structured?.summary && improved_structured?.summary && (
            <Card padding="md">
              <h3 className="text-sm font-semibold text-white mb-3">Professional Summary</h3>
              <div className="grid md:grid-cols-2 gap-3">
                <div className="bg-white/3 rounded-xl p-3 border border-white/5">
                  <p className="text-xs font-medium text-white/40 mb-2 flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-white/20 inline-block" />
                    Original
                  </p>
                  <p className="text-xs text-white/60 leading-relaxed">{original_structured.summary}</p>
                </div>
                <div className="bg-emerald-500/5 rounded-xl p-3 border border-emerald-500/20">
                  <p className="text-xs font-medium text-emerald-400 mb-2 flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                    AI-Improved
                  </p>
                  <p className="text-xs text-white/70 leading-relaxed">{improved_structured.summary}</p>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* ─── Tab: Download PDF ─────────────────────────────────────────── */}
      {activeTab === 'download' && (
        <div className="space-y-4">
          <Card padding="lg">
            <h3 className="text-base font-semibold text-white mb-1 flex items-center gap-2">
              <FileDown className="w-4.5 h-4.5 text-indigo-400" />
              Download AI-Improved CV as PDF
            </h3>
            <p className="text-sm text-white/40 mb-5">
              Laravel generates a professional PDF from your AI-optimized CV structure.
            </p>

            <div className="mb-5">
              <label className="block text-sm font-medium text-white/70 mb-2">Template Style</label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { id: 'modern',   label: 'Modern',   desc: 'Two-column, blue accent' },
                  { id: 'minimal',  label: 'Minimal',  desc: 'Clean, single-column' },
                  { id: 'executive',label: 'Executive', desc: 'Gold accent, premium' },
                ].map(({ id, label, desc }) => (
                  <button
                    key={id}
                    id={`template-${id}`}
                    onClick={() => setTemplate(id)}
                    className={`
                      p-3 rounded-xl border text-left transition-all
                      ${template === id
                        ? 'border-indigo-500 bg-indigo-500/15'
                        : 'border-white/10 bg-white/3 hover:border-white/20 hover:bg-white/5'}
                    `}
                  >
                    <p className={`text-sm font-semibold ${template === id ? 'text-indigo-300' : 'text-white'}`}>{label}</p>
                    <p className="text-xs text-white/40 mt-0.5">{desc}</p>
                  </button>
                ))}
              </div>
            </div>

            <button
              id="cv-download-pdf-button"
              onClick={() => onDownloadPdf(improved_structured, template, targetRole)}
              disabled={isPdfLoading || !improved_structured}
              className={`
                w-full flex items-center justify-center gap-2 py-3 px-5 rounded-xl font-semibold text-sm
                transition-all duration-200
                ${isPdfLoading
                  ? 'bg-indigo-600/50 text-white/50 cursor-not-allowed'
                  : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/40 hover:-translate-y-0.5'}
              `}
            >
              {isPdfLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Generating PDF…
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  Download {template.charAt(0).toUpperCase() + template.slice(1)} PDF
                </>
              )}
            </button>
          </Card>

          {/* ATS Score comparison card */}
          <Card padding="md" className="border-emerald-500/20 bg-emerald-500/5">
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <p className="text-xs text-white/40 mb-1">Original ATS Score</p>
                <p className={`text-2xl font-bold ${scoreColor(ats_score).text}`}>{Math.round(ats_score)}<span className="text-sm font-normal text-white/30">/100</span></p>
              </div>
              <ArrowRight className="w-5 h-5 text-white/20" />
              <div className="flex-1">
                <p className="text-xs text-white/40 mb-1">Improved ATS Score</p>
                <p className={`text-2xl font-bold ${scoreColor(improved_ats_score).text}`}>{Math.round(improved_ats_score)}<span className="text-sm font-normal text-white/30">/100</span></p>
              </div>
              <div className="text-right">
                <p className="text-xs text-emerald-400 font-medium">+{Math.round(improved_ats_score - ats_score)} pts</p>
                <p className="text-xs text-white/30">improvement</p>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function CvPage() {
  const [analysis, setAnalysis] = useState(null);
  const [filename, setFilename]  = useState('');
  const [targetRole, setTargetRole] = useState('Software Engineer');
  const [rawFile, setRawFile] = useState(null);

  // ── Analyze mutation
  const analyzeMutation = useMutation({
    mutationFn: async ({ file, role }) => {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('operation', 'cv/analyze');
      fd.append('payload[target_role]', role);
      const res = await cvApi.upload(fd);
      return extractObject(res);
    },
    onSuccess: (data) => {
      setAnalysis(data?.result ?? data);
      toast.success('CV analyzed successfully!');
    },
    onError: (err) => {
      toast.error(err?.response?.data?.message || 'Analysis failed. Check AI service is running.');
    },
  });

  // ── PDF download mutation
  const pdfMutation = useMutation({
    mutationFn: async ({ improved, template, role }) => {
      const res = await cvApi.downloadPdf(improved, template, role);
      const url  = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href     = url;
      link.download = `alumni-compass-cv-${template}-${Date.now()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    },
    onSuccess: () => toast.success('PDF downloaded!'),
    onError: () => toast.error('PDF generation failed. Ensure dompdf is installed.'),
  });

  const handleAnalyze = useCallback((file, role) => {
    setFilename(file.name);
    setTargetRole(role);
    setRawFile(file);
    setAnalysis(null);
    analyzeMutation.mutate({ file, role });
  }, [analyzeMutation]);

  const handleReset = () => {
    setAnalysis(null);
    setFilename('');
    setRawFile(null);
    analyzeMutation.reset();
    pdfMutation.reset();
  };

  const handleDownloadPdf = (improved, template, role) => {
    pdfMutation.mutate({ improved, template, role });
  };

  const isAnalyzing = analyzeMutation.isPending;

  return (
    <div
      className="min-h-screen space-y-6"
      style={{ background: 'radial-gradient(ellipse at top, rgba(99,102,241,0.06) 0%, transparent 60%)' }}
    >
      <PageHeader
        title="AI Resume Optimizer"
        description="Upload your CV for ATS scoring, grammar analysis, keyword detection, and AI-powered improvements"
      />

      {!analysis && (
        <Card padding="lg" className="border-white/10">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/30 to-purple-500/30 flex items-center justify-center">
              <Brain className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Upload Your CV</h2>
              <p className="text-xs text-white/40">6-step AI pipeline: Extract → Structure → Score → Improve → Compare → Export</p>
            </div>
          </div>

          <UploadZone onAnalyzed={handleAnalyze} isLoading={isAnalyzing} />

          {/* Feature pills */}
          <div className="mt-6 flex flex-wrap gap-2">
            {[
              { icon: Shield, label: 'ATS Scoring' },
              { icon: Target, label: 'Keyword Analysis' },
              { icon: BookOpen, label: 'Grammar Check' },
              { icon: Zap, label: 'Action Verbs' },
              { icon: Layers, label: 'Formatting Score' },
              { icon: FileDown, label: 'PDF Export' },
            ].map(({ icon: Icon, label }) => (
              <span key={label} className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/3 border border-white/8 rounded-full text-xs text-white/50">
                <Icon className="w-3 h-3 text-indigo-400" />
                {label}
              </span>
            ))}
          </div>
        </Card>
      )}

      {analysis && (
        <ResultsDashboard
          analysis={analysis}
          filename={filename}
          targetRole={targetRole}
          onReset={handleReset}
          onDownloadPdf={handleDownloadPdf}
          isPdfLoading={pdfMutation.isPending}
        />
      )}
    </div>
  );
}
