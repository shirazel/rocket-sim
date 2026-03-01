/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Rocket, 
  Wind, 
  History, 
  Settings2, 
  Play, 
  RotateCcw, 
  Sparkles, 
  Trash2, 
  Save,
  ChevronRight,
  Info,
  Lightbulb,
  ExternalLink,
  MessageCircle,
  HelpCircle,
  BookOpen,
  Download,
  FileText,
  FileDown
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { RocketParams, FlightData, INITIAL_PARAMS } from './types';
import { PREDEFINED_FACTORS, EnvironmentalFactor } from './constants/environmentalFactors';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { 
  Search, 
  X, 
  Check, 
  Cloud, 
  Layers, 
  Zap, 
  Ghost 
} from 'lucide-react';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Components ---

const RocketVisualizer = ({ params }: { params: RocketParams }) => {
  const { bodyLength, noseLength, wingSize, wingPosition } = params;
  
  // Scale factors for SVG - Reduced to 3 to prevent cutoff
  const scale = 3;
  const bodyW = 20;
  const bodyH = bodyLength * scale;
  const noseH = noseLength * scale;
  const wingW = wingSize * scale;
  const wingH = wingSize * 0.8 * scale;
  
  return (
    <div className="relative w-full h-64 flex items-center justify-center bg-slate-50 rounded-2xl border border-slate-200 overflow-hidden">
      <div className="absolute inset-0 opacity-10 pointer-events-none">
        <div className="grid grid-cols-10 grid-rows-10 h-full w-full">
          {Array.from({ length: 100 }).map((_, i) => (
            <div key={i} className="border border-slate-400" />
          ))}
        </div>
      </div>
      
      <svg width="200" height="240" viewBox="0 0 200 240" className="drop-shadow-xl">
        <g transform={`translate(100, ${230 - bodyH - noseH})`}>
          {/* Nose */}
          <path 
            d={`M -${bodyW/2} ${noseH} L 0 0 L ${bodyW/2} ${noseH} Z`} 
            fill="#f8fafc" 
            stroke="#1e293b" 
            strokeWidth="2" 
          />
          
          {/* Body */}
          <rect 
            x={-bodyW/2} 
            y={noseH} 
            width={bodyW} 
            height={bodyH} 
            fill="#ffffff" 
            stroke="#1e293b" 
            strokeWidth="2" 
          />
          
          {/* Wings */}
          <g transform={`translate(0, ${noseH + bodyH * (1 - wingPosition)})`}>
            {/* Left Wing */}
            <path 
              d={`M -${bodyW/2} 0 L -${bodyW/2 + wingW} ${wingH} L -${bodyW/2} ${wingH/2} Z`} 
              fill="#e2e8f0" 
              stroke="#1e293b" 
              strokeWidth="2" 
            />
            {/* Right Wing */}
            <path 
              d={`M ${bodyW/2} 0 L ${bodyW/2 + wingW} ${wingH} L ${bodyW/2} ${wingH/2} Z`} 
              fill="#e2e8f0" 
              stroke="#1e293b" 
              strokeWidth="2" 
            />
          </g>
        </g>
      </svg>
    </div>
  );
};

export default function App() {
  const [params, setParams] = useState<RocketParams>(INITIAL_PARAMS);
  const [flights, setFlights] = useState<FlightData[]>([]);
  const [currentFlight, setCurrentFlight] = useState<FlightData | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [note, setNote] = useState('');
  const [studentAnswer, setStudentAnswer] = useState('');
  const [copied, setCopied] = useState(false);
  const [showResearchModal, setShowResearchModal] = useState(false);
  const [showLaunchHint, setShowLaunchHint] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [animationProgress, setAnimationProgress] = useState(0);
  const historyRef = useRef<HTMLDivElement>(null);
  const flightViewRef = useRef<HTMLDivElement>(null);
  
  // New states for environmental factors
  const [selectedFactorIds, setSelectedFactorIds] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  const generateResearchQuestion = (p: RocketParams, factors: string[], dist: number) => {
    if (factors.some(f => f.includes('רוח נגדית'))) {
      return "חשוב: כיצד השפיעה הרוח הנגדית על המרחק והגובה של הרקטה? האם היית משנה משהו במבנה כדי להתמודד איתה?";
    }
    if (p.wingSize > 15) {
      return "שים לב לכנפיים הגדולות: האם הן תרמו לעילוי או יצרו גרר (התנגדות) שהאט את הטיסה?";
    }
    if (p.bodyLength > 40) {
      return "הרקטה שלך ארוכה במיוחד: כיצד לדעתך אורך הגוף משפיע על היציבות שלה בזמן הטיסה?";
    }
    if (factors.includes('שיגור על הירח')) {
      return "בשיגור על הירח אין אוויר: מדוע לדעתך הרקטה הגיעה למרחק כזה למרות שאין לה כנפיים שיעזרו לה 'לדאות'?";
    }
    if (factors.includes('נייר בריסטול עבה') || factors.includes('קרטון ביצוע')) {
      return "השתמשת בחומר כבד: כיצד המשקל השפיע על יכולת הרקטה לצבור גובה?";
    }
    return "משימת חקר: מהו הגורם המרכזי שהשפיע על הטיסה הזו לדעתך? (מבנה, חומר או תנאי סביבה)";
  };

  const selectedFactors = useMemo(() => 
    PREDEFINED_FACTORS.filter(f => selectedFactorIds.includes(f.id)),
  [selectedFactorIds]);

  const filteredFactors = useMemo(() => {
    if (!searchTerm) return PREDEFINED_FACTORS;
    return PREDEFINED_FACTORS.filter(f => 
      f.label.toLowerCase().includes(searchTerm.toLowerCase()) || 
      f.category.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm]);

  const toggleFactor = (id: string) => {
    const factor = PREDEFINED_FACTORS.find(f => f.id === id);
    if (!factor) return;

    setSelectedFactorIds(prev => {
      const isAlreadySelected = prev.includes(id);
      
      if (isAlreadySelected) {
        return prev.filter(fid => fid !== id);
      } else {
        // If the factor belongs to a conflict group, remove other factors from that group
        if (factor.conflictGroup) {
          const conflictingIds = PREDEFINED_FACTORS
            .filter(f => f.conflictGroup === factor.conflictGroup && f.id !== id)
            .map(f => f.id);
          return [...prev.filter(fid => !conflictingIds.includes(fid)), id];
        }
        return [...prev, id];
      }
    });
  };

  useEffect(() => {
    if (currentFlight && !isSimulating) {
      setAnimationProgress(0);
      const duration = 2000;
      const start = performance.now();
      
      const animate = (time: number) => {
        const elapsed = time - start;
        const progress = Math.min(elapsed / duration, 1);
        setAnimationProgress(progress);
        if (progress < 1) {
          requestAnimationFrame(animate);
        }
      };
      requestAnimationFrame(animate);
    }
  }, [currentFlight, isSimulating]);

  const visibleTrajectory = useMemo(() => {
    if (!currentFlight) return [];
    if (animationProgress === 1) return currentFlight.trajectory;
    const count = Math.max(1, Math.floor(animationProgress * currentFlight.trajectory.length));
    return currentFlight.trajectory.slice(0, count);
  }, [currentFlight, animationProgress]);

  const chartLimits = useMemo(() => {
    if (!currentFlight) return { xMax: 100, yMax: 50 };
    const xMax = currentFlight.trajectory[currentFlight.trajectory.length - 1].x;
    const yMax = Math.max(...currentFlight.trajectory.map(p => p.y)) * 1.2;
    return { xMax, yMax: Math.max(yMax, 10) };
  }, [currentFlight]);

  const RocketDot = (props: any) => {
    const { cx, cy, index, data } = props;
    if (index !== data.length - 1 || animationProgress === 0) return null;
    
    // Calculate angle
    let angle = -45;
    if (index > 0) {
      const p1 = data[index - 1];
      const p2 = data[index];
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      angle = -Math.atan2(dy, dx) * 180 / Math.PI;
    }

    return (
      <g transform={`translate(${cx}, ${cy}) rotate(${angle})`}>
        <Rocket 
          size={24} 
          className="text-indigo-600 fill-indigo-100" 
          style={{ transform: 'translate(-12px, -12px) rotate(45deg)' }} 
        />
      </g>
    );
  };

  // Clear current flight results when parameters or factors change to avoid confusion
  useEffect(() => {
    setCurrentFlight(null);
  }, [params, selectedFactorIds]);

  const handleResearchQuestionClick = () => {
    if (!currentFlight) {
      setShowLaunchHint(true);
      setTimeout(() => setShowLaunchHint(false), 3000);
      return;
    }
    setShowResearchModal(true);
  };

  const runSimulation = async () => {
    setIsSimulating(true);
    setCurrentFlight(null);
    setNote('');
    setStudentAnswer('');
    
    // Scroll to flight view with a slight delay to ensure state update doesn't interrupt it
    setTimeout(() => {
      if (flightViewRef.current) {
        const yOffset = -100; // Offset for the sticky header
        const element = flightViewRef.current;
        const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    }, 100);
    
    try {
      const { bodyLength, noseLength, wingSize, wingPosition } = params;
      
      const stability = 1 - Math.abs(wingPosition - 0.25) * 2;
      const drag = (bodyLength * 0.1 + wingSize * 0.2) / 10;
      const lift = (wingSize * 0.5) / 10;
      
      // Calculate modifier from predefined factors
      let speedModifier = 1.0;
      let appliedFactors: string[] = [];
      
      selectedFactors.forEach(f => {
        speedModifier *= f.modifier;
        appliedFactors.push(f.label);
      });

      const baseDistance = (noseLength * 2 + bodyLength * 0.5 + wingSize * 1.5);
      const finalDistance = Math.max(5, baseDistance * stability * (1 - drag * 0.2) * speedModifier);
      const finalAltitude = Math.max(2, (wingSize * 2 + noseLength) * stability * 0.5 * speedModifier);
      
      const trajectory = [];
      const steps = 20;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = t * finalDistance;
        const y = 4 * finalAltitude * t * (1 - t) + (lift * Math.sin(t * Math.PI));
        trajectory.push({ x: Number(x.toFixed(2)), y: Number(Math.max(0, y).toFixed(2)) });
      }

      const newFlight: FlightData = {
        id: Math.random().toString(36).substr(2, 9),
        timestamp: Date.now(),
        params: { ...params },
        distance: Number(finalDistance.toFixed(2)),
        maxAltitude: Number(finalAltitude.toFixed(2)),
        trajectory,
        notes: '',
        appliedFactors,
        researchQuestion: generateResearchQuestion(params, appliedFactors, finalDistance),
      };

      // Small delay for visual effect
      setTimeout(() => {
        setCurrentFlight(newFlight);
        setIsSimulating(false);
      }, 300);

    } catch (error) {
      console.error("Simulation error:", error);
      setIsSimulating(false);
    }
  };

  const saveFlight = () => {
    if (currentFlight) {
      setFlights([ { ...currentFlight, notes: note, studentAnswer: studentAnswer }, ...flights]);
      setCurrentFlight(null);
      setNote('');
      setStudentAnswer('');
    }
  };

  const deleteFlight = (id: string) => {
    setFlights(flights.filter(f => f.id !== id));
  };

  const getAIPromptText = (flight: FlightData) => {
    const { params, distance, maxAltitude, appliedFactors, researchQuestion } = flight;
    const factorsText = appliedFactors && appliedFactors.length > 0 ? appliedFactors.join(', ') : 'ללא גורמים מיוחדים';
    
    return `שלום, אני חוקר רקטות נייר. בשיגור האחרון שלי השתמשתי בפרמטרים הבאים:
- אורך גוף: ${params.bodyLength} ס"מ
- אורך חרטום: ${params.noseLength} ס"מ
- גודל כנפיים: ${params.wingSize} ס"מ
- מיקום כנפיים: ${Math.round(params.wingPosition * 100)}% מהתחתית
- גורמים משפיעים: ${factorsText}

הרקטה הגיעה למרחק של ${distance} מטרים ולגובה מקסימלי של ${maxAltitude} מטרים.
השאלה שלי היא: ${researchQuestion}

הנחיות למענה (חשוב!):
1. לפני שתענה על השאלה, שאל אותי בן כמה אני כדי שתוכל להתאים את רמת ההסבר לגיל שלי.
2. לאחר שאענה, ספק הסבר ענייני, קצר מאוד (עד 4 שורות) וממוקד המקשר בין הפרמטרים שבחרתי לבין התוצאות שהתקבלו (המרחק והגובה).
3. אל תשתמש במחמאות ("שאלה מצוינת") או בהקדמות מיותרות. ענה ישר ולעניין.`;
  };

  const copyAIPrompt = () => {
    if (!currentFlight) return;
    const prompt = getAIPromptText(currentFlight);
    navigator.clipboard.writeText(prompt).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const exportToWord = () => {
    if (flights.length === 0) return;

    const header = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' 
            xmlns:w='urn:schemas-microsoft-com:office:word' 
            xmlns='http://www.w3.org/TR/REC-html40'>
      <head>
        <meta charset='utf-8'>
        <title>יומן טיסות - רקטות נייר</title>
        <style>
          body { font-family: 'Arial', sans-serif; direction: rtl; }
          table { border-collapse: collapse; width: 100%; margin-bottom: 20px; }
          th, td { border: 1px solid #ccc; padding: 8px; text-align: right; vertical-align: top; }
          th { background-color: #f2f2f2; }
          .header { text-align: center; color: #4f46e5; }
          .meta { color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <h1 class="header">יומן תיעוד טיסות - סימולטור רקטות נייר</h1>
        <p class="meta">תאריך הפקה: ${new Date().toLocaleDateString('he-IL')}</p>
        <hr/>
    `;

    let content = "<table><thead><tr><th>זמן</th><th>פרמטרים וגורמים</th><th>תוצאות</th><th>הערות ותשובות חקר</th></tr></thead><tbody>";

    flights.forEach(f => {
      const time = new Date(f.timestamp).toLocaleTimeString('he-IL');
      const paramsStr = `אורך גוף: ${f.params.bodyLength} ס"מ, חרטום: ${f.params.noseLength} ס"מ, כנפיים: ${f.params.wingSize} ס"מ, מיקום: ${Math.round(f.params.wingPosition * 100)}%`;
      const factorsStr = f.appliedFactors && f.appliedFactors.length > 0 ? f.appliedFactors.join(', ') : 'ללא גורמים מיוחדים';
      const resultsStr = `מרחק: ${f.distance} מ'<br/>גובה מקסימלי: ${f.maxAltitude} מ'`;
      const notesStr = `<b>הערה:</b> ${f.notes || '-'}<br/><br/><b>תשובת חקר:</b> ${f.studentAnswer || '-'}`;

      content += `
        <tr>
          <td>${time}</td>
          <td>${paramsStr}<br/><br/><i>גורמים: ${factorsStr}</i></td>
          <td>${resultsStr}</td>
          <td>${notesStr}</td>
        </tr>
      `;
    });

    content += "</tbody></table>";
    const footer = "<p style='text-align:center; font-size:10px; color:#999;'>הופק באמצעות סימולטור רקטות נייר - מעבדת חקר דיגיטלית</p></body></html>";

    const source = header + content + footer;
    const blob = new Blob(['\ufeff', source], {
      type: 'application/msword'
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `paper-rocket-log-${new Date().toLocaleDateString('he-IL').replace(/\//g, '-')}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const exportToPDF = () => {
    if (flights.length === 0) return;
    window.print();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-100" dir="rtl">
      {/* Header */}
      <header className="bg-white border-bottom border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
              <Rocket size={24} />
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-tight">סימולטור רקטות נייר <span className="text-[10px] bg-indigo-100 text-indigo-600 px-1 rounded">v2.1</span></h1>
              <p className="text-[10px] text-slate-400 font-mono">Project ID: soud7cony6npgpeaup7ccm</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setParams(INITIAL_PARAMS)}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              title="איפוס פרמטרים"
            >
              <RotateCcw size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* Research Question Modal */}
      <AnimatePresence>
        {showResearchModal && currentFlight && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 flex flex-col max-h-[90vh] relative"
            >
              {/* Close Button */}
              <button 
                onClick={() => setShowResearchModal(false)}
                className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors z-10"
              >
                <X size={20} />
              </button>

              <div className="p-8 space-y-6 text-center overflow-y-auto custom-scrollbar">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <h3 className="text-xl font-black text-indigo-900">שאלת חקר למחשבה</h3>
                    <p className="text-xs text-indigo-700 font-bold leading-relaxed px-4">
                      העתיקו את השאלה המלאה למטה לכל צ'אט בינה מלאכותית (GPT, Gemini וכד'), קראו את התשובה וסכמו את המסקנות שלכם ביומן הטיסות.
                    </p>
                  </div>
                  
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-right">
                    <p className="text-slate-700 text-sm whitespace-pre-wrap font-medium leading-relaxed">
                      {getAIPromptText(currentFlight)}
                    </p>
                  </div>
                </div>

                <div className="bg-indigo-50 p-4 rounded-2xl border border-indigo-100">
                  <button 
                    onClick={copyAIPrompt}
                    className={cn(
                      "w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-all",
                      copied 
                        ? "bg-emerald-500 text-white shadow-lg shadow-emerald-200" 
                        : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-200"
                    )}
                  >
                    {copied ? <Check size={18} /> : <Sparkles size={18} />}
                    {copied ? 'השאלה הועתקה!' : 'לחץ להעתקת השאלה ל-AI'}
                  </button>
                </div>

                <button 
                  onClick={() => setShowResearchModal(false)}
                  className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold transition-colors shrink-0"
                >
                  הבנתי, אמשיך לסיכום המסקנות
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <main className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Controls & AI */}
        <div className="lg:col-span-4 space-y-6">
          {/* Rocket Visualization */}
          <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <Info size={18} className="text-slate-400" />
              <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">תצוגת מבנה</h3>
            </div>
            <RocketVisualizer params={params} />
          </section>

          {/* Rocket Structure (Handles) */}
          <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center gap-2 mb-6">
              <Settings2 size={20} className="text-indigo-600" />
              <h2 className="font-bold">מבנה הרקטה</h2>
            </div>
            
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <label className="text-slate-600">אורך גוף (ס"מ)</label>
                  <span className="font-mono font-bold text-indigo-600">{params.bodyLength}</span>
                </div>
                <input 
                  type="range" min="10" max="50" step="1"
                  value={params.bodyLength}
                  onChange={(e) => {
                    setParams({ ...params, bodyLength: parseInt(e.target.value) });
                  }}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <label className="text-slate-600">אורך החרטום (ס"מ)</label>
                  <span className="font-mono font-bold text-indigo-600">{params.noseLength}</span>
                </div>
                <input 
                  type="range" min="1" max="25" step="1"
                  value={params.noseLength}
                  onChange={(e) => {
                    setParams({ ...params, noseLength: parseInt(e.target.value) });
                  }}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <label className="text-slate-600">גודל כנפיים (ס"מ)</label>
                  <span className="font-mono font-bold text-indigo-600">{params.wingSize}</span>
                </div>
                <input 
                  type="range" min="5" max="20" step="1"
                  value={params.wingSize}
                  onChange={(e) => {
                    setParams({ ...params, wingSize: parseInt(e.target.value) });
                  }}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <label className="text-slate-600">מיקום כנפיים</label>
                  <span className="font-mono font-bold text-indigo-600">{Math.round(params.wingPosition * 100)}%</span>
                </div>
                <input 
                  type="range" min="0" max="1" step="0.05"
                  value={params.wingPosition}
                  onChange={(e) => {
                    setParams({ ...params, wingPosition: parseFloat(e.target.value) });
                  }}
                  className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                />
              </div>
            </div>
          </section>

          {/* Environmental Factors Selector */}
          <section className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Wind size={20} className="text-indigo-600" />
                <h2 className="font-bold">ניתן להוסיף משתני סביבה וחומרים</h2>
              </div>
              
              <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                <input 
                  type="text"
                  placeholder="חפש חומרים, מזג אוויר..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pr-9 pl-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                />
              </div>

              <div className="max-h-40 overflow-y-auto pr-1 space-y-1.5 custom-scrollbar">
                {filteredFactors.length === 0 ? (
                  <p className="text-center py-4 text-slate-400 text-[10px] italic">לא נמצאו גורמים תואמים...</p>
                ) : (
                  <div className="grid grid-cols-1 gap-1">
                    {filteredFactors.map(factor => (
                      <button
                        key={factor.id}
                        onClick={() => toggleFactor(factor.id)}
                        className={cn(
                          "flex items-center justify-between p-2 rounded-lg border text-right transition-all group",
                          selectedFactorIds.includes(factor.id) 
                            ? "bg-indigo-50 border-indigo-200 text-indigo-700" 
                            : "bg-white border-slate-100 text-slate-600 hover:border-slate-300"
                        )}
                      >
                        <div className="flex items-center gap-2">
                          <span className={cn(
                            "text-[8px] px-1 py-0.5 rounded-full font-bold uppercase",
                            factor.category === 'חומר' ? "bg-amber-100 text-amber-700" :
                            factor.category === 'מזג אוויר' ? "bg-blue-100 text-blue-700" :
                            factor.category === 'תוספות' ? "bg-purple-100 text-purple-700" :
                            "bg-emerald-100 text-emerald-700"
                          )}>
                            {factor.category}
                          </span>
                          <span className="text-xs font-medium">{factor.label}</span>
                        </div>
                        {selectedFactorIds.includes(factor.id) ? (
                          <Check size={12} className="text-indigo-600" />
                        ) : (
                          <div className="w-3 h-3 rounded-full border border-slate-200 group-hover:border-slate-400" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected Factors Chips */}
              {selectedFactors.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                  {selectedFactors.map(factor => (
                    <button
                      key={factor.id}
                      onClick={() => toggleFactor(factor.id)}
                      className="flex items-center gap-1 px-2 py-0.5 bg-indigo-600 text-white rounded-full text-[10px] font-bold hover:bg-indigo-700 transition-colors"
                    >
                      {factor.label}
                      <X size={10} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-8">
              <button 
                onClick={runSimulation}
                disabled={isSimulating}
                className="w-full py-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-indigo-100 active:scale-95"
              >
                {isSimulating ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Play size={20} />
                )}
                {isSimulating ? 'מחשב...' : 'שגר רקטה!'}
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: Visualization & History */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Main Flight Path Visualization */}
          <div ref={flightViewRef} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Wind size={18} className="text-slate-400" />
                <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">מסלול טיסה אחרון</h3>
              </div>
              <div className="h-80 bg-slate-50 rounded-2xl border border-slate-200 p-4 relative overflow-hidden">
                {isSimulating && (
                  <div className="absolute inset-0 z-10 bg-slate-50/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
                    <div className="w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin" />
                    <p className="text-indigo-900 font-bold animate-pulse">מתכוננים לטיסה...</p>
                  </div>
                )}
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={visibleTrajectory}>
                    <defs>
                      <linearGradient id="colorY" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis 
                      dataKey="x" 
                      type="number"
                      domain={[0, chartLimits.xMax]}
                      label={{ value: 'מרחק (מ\')', position: 'insideBottom', offset: -5, fontSize: 10 }} 
                      fontSize={10}
                    />
                    <YAxis 
                      type="number"
                      domain={[0, chartLimits.yMax]}
                      label={{ value: 'גובה (מ\')', angle: -90, position: 'insideLeft', fontSize: 10 }} 
                      fontSize={10}
                    />
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                      labelFormatter={(val) => `מרחק: ${val} מ'`}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="y" 
                      stroke="#4f46e5" 
                      strokeWidth={3}
                      fillOpacity={1} 
                      fill="url(#colorY)" 
                      isAnimationActive={false}
                      dot={<RocketDot data={visibleTrajectory} />}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Results Summary & Research Button */}
            <div className="mt-6 p-4 bg-indigo-50 rounded-xl border border-indigo-100 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="flex flex-wrap gap-8">
                {currentFlight ? (
                  <>
                    <div>
                      <p className="text-xs text-indigo-600 font-bold uppercase">מרחק טיסה</p>
                      <p className="text-2xl font-black text-indigo-900">{currentFlight.distance} מ'</p>
                    </div>
                    <div>
                      <p className="text-xs text-indigo-600 font-bold uppercase">גובה מקסימלי</p>
                      <p className="text-2xl font-black text-indigo-900">{currentFlight.maxAltitude} מ'</p>
                    </div>
                    {currentFlight.appliedFactors && currentFlight.appliedFactors.length > 0 && (
                      <div className="border-r border-indigo-200 pr-8">
                        <p className="text-xs text-indigo-600 font-bold uppercase">גורמים משפיעים</p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {currentFlight.appliedFactors.map((factor, idx) => (
                            <span key={idx} className="text-[10px] bg-indigo-200 text-indigo-800 px-1.5 py-0.5 rounded font-bold">
                              {factor}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex items-center gap-2 text-indigo-300 italic text-sm py-2">
                    <Rocket size={18} className="animate-pulse" />
                    ממתין לשיגור הרקטה...
                  </div>
                )}
              </div>

              <div className="relative">
                <button 
                  onClick={handleResearchQuestionClick}
                  className={cn(
                    "flex items-center gap-2 px-6 py-3 rounded-xl font-bold transition-all shadow-lg active:scale-95",
                    currentFlight 
                      ? "bg-amber-500 hover:bg-amber-600 text-white shadow-amber-100" 
                      : "bg-slate-200 text-slate-400 cursor-not-allowed"
                  )}
                >
                  <HelpCircle size={20} />
                  שאלת חקר
                </button>
                <AnimatePresence>
                  {showLaunchHint && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10, scale: 0.9 }}
                      animate={{ opacity: 1, y: -20, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.9 }}
                      className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 bg-slate-800 text-white text-[10px] p-2 rounded-xl shadow-xl z-50 text-center font-bold border border-slate-700"
                    >
                      <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-slate-800 rotate-45 border-b border-r border-slate-700" />
                      שגר תחילה את הרקטה כדי לקבל שאלת חקר!
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {currentFlight && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 space-y-4"
              >
                {/* Summary & Conclusions */}
                <div className="p-6 bg-white rounded-xl border-2 border-indigo-100 shadow-sm space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-100 text-indigo-600 rounded-lg shrink-0">
                      <BookOpen size={20} />
                    </div>
                    <h4 className="font-bold text-indigo-900">סיכום מסקנות מהטיסה</h4>
                  </div>
                  
                  <div className="space-y-2">
                    <textarea 
                      placeholder="לאחר שהתייעצת עם ה-AI או חשבת על השאלה, כתוב כאן את המסקנות שלך..."
                      value={studentAnswer}
                      onChange={(e) => setStudentAnswer(e.target.value)}
                      className="w-full h-24 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none transition-all"
                    />
                  </div>

                  <div className="flex flex-col md:flex-row gap-3">
                    <div className="flex-1">
                      <input 
                        type="text" 
                        placeholder="הערה קצרה (אופציונלי)..."
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        className="w-full px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <button 
                      onClick={saveFlight}
                      className="px-8 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold flex items-center justify-center gap-2 hover:bg-indigo-700 transition-all shadow-md active:scale-95"
                    >
                      <Save size={16} />
                      שמור ביומן הטיסות
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </div>

          {/* Flight History */}
          <section id="flight-history" ref={historyRef} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <History size={20} className="text-slate-400" />
                <h2 className="font-bold">יומן תיעוד טיסות</h2>
              </div>
              <div className="flex items-center gap-3">
                {flights.length > 0 && (
                  <div className="flex gap-2">
                    <button 
                      onClick={exportToWord}
                      className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-lg text-xs font-bold transition-all"
                      title="הורד כקובץ Word"
                    >
                      <FileDown size={14} />
                      שמור לוורד (Word)
                    </button>
                    <button 
                      onClick={exportToPDF}
                      className="flex items-center gap-2 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-lg text-xs font-bold transition-all"
                      title="הדפס או שמור כ-PDF"
                    >
                      <Download size={14} />
                      הדפס / PDF
                    </button>
                  </div>
                )}
                <span className="text-xs font-bold bg-slate-100 text-slate-500 px-2 py-1 rounded-full">
                  {flights.length} טיסות תועדו
                </span>
              </div>
            </div>

            <div className="space-y-4">
              <AnimatePresence mode="popLayout">
                {flights.length === 0 ? (
                  <div className="text-center py-12 text-slate-400">
                    <History size={48} className="mx-auto mb-4 opacity-20" />
                    <p>טרם תועדו טיסות. שגר רקטה ושמור את הממצאים!</p>
                  </div>
                ) : (
                  flights.map((flight) => (
                    <motion.div 
                      key={flight.id}
                      layout
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="p-4 bg-slate-50 rounded-xl border border-slate-100 hover:border-indigo-200 transition-colors group"
                    >
                      <div className="flex flex-col md:flex-row justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono text-slate-400">
                              {new Date(flight.timestamp).toLocaleTimeString('he-IL')}
                            </span>
                            <span className="text-sm font-bold text-indigo-600">
                              מרחק: {flight.distance} מ' | גובה: {flight.maxAltitude} מ'
                            </span>
                          </div>
                          <p className="text-sm text-slate-700 font-medium">
                            {flight.notes || <span className="italic text-slate-400">אין הערות</span>}
                          </p>
                          {flight.studentAnswer && (
                            <div className="mt-3 p-3 bg-amber-50 rounded-lg border border-amber-100">
                              <p className="text-[10px] text-amber-600 font-bold uppercase mb-1 flex items-center gap-1">
                                <BookOpen size={10} />
                                תשובת חקר:
                              </p>
                              <p className="text-xs text-slate-700 italic">"{flight.studentAnswer}"</p>
                            </div>
                          )}
                          {flight.appliedFactors && flight.appliedFactors.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {flight.appliedFactors.map((factor, idx) => (
                                <span key={idx} className="text-[9px] bg-indigo-100 text-indigo-600 px-1 py-0.5 rounded font-bold">
                                  {factor}
                                </span>
                              ))}
                            </div>
                          )}
                          <div className="flex gap-3 pt-2">
                            <span className="text-[10px] bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-500">גוף: {flight.params.bodyLength}</span>
                            <span className="text-[10px] bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-500">חרטום: {flight.params.noseLength}</span>
                            <span className="text-[10px] bg-white border border-slate-200 px-1.5 py-0.5 rounded text-slate-500">כנפיים: {flight.params.wingSize}</span>
                          </div>
                        </div>
                        
                        <button 
                          onClick={() => deleteFlight(flight.id)}
                          className="self-start p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </section>
        </div>
      </main>
      
      <footer className="max-w-7xl mx-auto px-4 py-12 text-center text-slate-400 text-sm">
        <div className="flex flex-col items-center gap-2">
          <p>© שירה רוט זליקוביץ מומחית טכנולוגיות למידה והוראה יצירתית עם AI</p>
          <div className="flex items-center gap-4">
            <a 
              href="https://www.lomdot.org/" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-indigo-400 hover:text-indigo-500 transition-colors font-medium"
            >
              <ExternalLink size={14} />
              אתר
            </a>
            <span className="text-slate-300">|</span>
            <a 
              href="https://wa.me/972523930628" 
              target="_blank" 
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-emerald-500 hover:text-emerald-600 transition-colors font-medium"
            >
              <MessageCircle size={14} />
              דברו איתי בווצאפ
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
