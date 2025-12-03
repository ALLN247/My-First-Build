import React, { useState, useEffect } from 'react';
import { LessonRequest, LessonArtifacts, AppState, SavedLesson, ProgressiveLessonPlan } from './types';
import { generateLessonPlanContent, generateSupportingArtifacts, generateProgressiveLessonPlan } from './services/geminiService';
import { getUserProfile, getTeachingHistorySummary, saveLesson } from './services/storageService';
import { getPreviousLessonContext, exportLessonPlanToGoogleDocs } from './services/googleDriveService';
import InputSection from './components/InputSection';
import ArtifactViewer from './components/ArtifactViewer';
import TranscriptFeedback from './components/TranscriptFeedback';
import UserProfileComponent from './components/UserProfile';
import Dashboard from './components/Dashboard';
import Button from './components/Button';
import ProgressiveMemory from './components/ProgressiveMemory';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.API_KEY_SELECTION);
  
  // Data State
  const [currentRequest, setCurrentRequest] = useState<LessonRequest | null>(null);
  const [artifacts, setArtifacts] = useState<LessonArtifacts>({
    lessonPlan: '',
    teacherNotes: '',
    studentNotes: '',
    assessment: '',
    rubric: '',
    slideDeck: [],
    visualAids: [],
  });

  // Progressive Memory State
  const [progressivePlan, setProgressivePlan] = useState<ProgressiveLessonPlan | null>(null);

  // Initialization Check (API Key + Profile)
  useEffect(() => {
    const init = async () => {
      // 1. Check API Key
      if (window.aistudio && window.aistudio.hasSelectedApiKey) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (!hasKey) {
          setAppState(AppState.API_KEY_SELECTION);
          return;
        }
      }

      // 2. Check Profile
      const profile = getUserProfile();
      if (!profile) {
        setAppState(AppState.PROFILE_CREATION);
      } else {
        setAppState(AppState.DASHBOARD);
      }
    };
    init();
  }, []);

  const handleSelectApiKey = async () => {
    if (window.aistudio && window.aistudio.openSelectKey) {
      await window.aistudio.openSelectKey();
      // Optimistically proceed after selection (resolves race condition)
      const profile = getUserProfile();
      setAppState(profile ? AppState.DASHBOARD : AppState.PROFILE_CREATION);
    } else {
      console.warn("AI Studio API Key selection not available in this environment.");
      // Fallback for dev/manual environments
      const profile = getUserProfile();
      setAppState(profile ? AppState.DASHBOARD : AppState.PROFILE_CREATION);
    }
  };

  const handleChangeKey = async () => {
    if (window.aistudio && window.aistudio.openSelectKey) {
      await window.aistudio.openSelectKey();
      // No state change needed, just key update
    }
  };

  const handleLessonGeneration = async (request: LessonRequest) => {
    setCurrentRequest(request);
    try {
      setAppState(AppState.GENERATING_PLAN);
      
      // Step 0: Get Context
      const history = getTeachingHistorySummary();

      // Step 1: Generate Lesson Plan with History Context
      const plan = await generateLessonPlanContent(request, history);
      setArtifacts(prev => ({ ...prev, lessonPlan: plan }));
      
      setAppState(AppState.GENERATING_EXTRAS);
      
      // Step 2: Generate all other artifacts based on the plan
      const extras = await generateSupportingArtifacts(plan);
      setArtifacts(prev => ({
        ...prev,
        ...extras
      }));

      setAppState(AppState.VIEWING);
    } catch (error) {
      console.error("Failed generation", error);
      setAppState(AppState.INPUT); 
      alert("Failed to generate content. Please check your API key permissions (requires Billing enabled project) or connection.");
    }
  };

  const handleSaveLesson = () => {
    if (!currentRequest) return;
    
    const newLesson: SavedLesson = {
      id: crypto.randomUUID(),
      dateCreated: new Date().toISOString(),
      request: currentRequest,
      artifacts: artifacts,
      summary: artifacts.lessonPlan.slice(0, 150) + "..." // Simple summary for now
    };
    
    saveLesson(newLesson);
    alert("Lesson saved successfully!");
  };

  const handleViewLesson = (lesson: SavedLesson) => {
    setCurrentRequest(lesson.request);
    setArtifacts(lesson.artifacts);
    setAppState(AppState.VIEWING);
  };

  const handleProgressiveMemoryGeneration = async (transcript: string) => {
    try {
      setAppState(AppState.GENERATING_PROGRESSIVE);

      // Fetch previous lesson context from Google Drive
      let previousContext = null;
      try {
        previousContext = await getPreviousLessonContext();
      } catch (error) {
        console.warn('Could not fetch previous lesson context from Google Drive:', error);
        // Continue anyway - the AI can work without previous context
      }

      // Generate progressive lesson plan
      const plan = await generateProgressiveLessonPlan({
        previousPlan: previousContext?.projectedNextSteps || previousContext?.content,
        currentTranscript: transcript,
        previousLessonDate: previousContext?.date,
        previousFileName: previousContext?.fileName,
      });

      // Try to export to Google Docs (optional - may fail if not configured)
      try {
        const docId = await exportLessonPlanToGoogleDocs(
          plan.observation,
          plan.pivot,
          plan.tomorrowsPlan
        );
        plan.googleDocId = docId;
      } catch (error) {
        console.warn('Could not export to Google Docs:', error);
        // Continue anyway - the plan is still generated
      }

      setProgressivePlan(plan);
      setAppState(AppState.PROGRESSIVE_MEMORY);
    } catch (error) {
      console.error('Failed to generate progressive lesson plan:', error);
      setAppState(AppState.PROGRESSIVE_MEMORY);
      alert('Failed to generate progressive lesson plan. Please check your API key and try again.');
    }
  };

  const renderContent = () => {
    switch (appState) {
      case AppState.API_KEY_SELECTION:
        return (
           <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
             <div className="mb-8 p-6 bg-white rounded-full shadow-lg border-2 border-yellow-400">
               <div className="text-6xl">🔑</div>
             </div>
             <h1 className="text-4xl font-black text-indigo-900 mb-4 tracking-tight">Teach Transformations</h1>
             <p className="text-lg text-slate-600 max-w-xl mb-8">
               To access the advanced AI features (Gemini 3 Pro & Imagen), please connect a Google Cloud Project with a valid API key.
             </p>
             <div className="space-y-4">
                <Button onClick={handleSelectApiKey} size="lg" className="w-full md:w-auto shadow-xl hover:shadow-2xl hover:-translate-y-1">
                   Select API Key
                </Button>
                <div className="text-sm text-slate-500">
                  <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="underline hover:text-indigo-600">
                    View Billing Documentation
                  </a>
                </div>
             </div>
           </div>
        );

      case AppState.PROFILE_CREATION:
        return (
          <UserProfileComponent 
            onComplete={() => setAppState(AppState.DASHBOARD)} 
            existingProfile={getUserProfile()}
          />
        );

      case AppState.DASHBOARD:
        return (
          <Dashboard
            onCreateNew={() => setAppState(AppState.INPUT)}
            onEditProfile={() => setAppState(AppState.PROFILE_CREATION)}
            onViewLesson={handleViewLesson}
            onProgressiveMemory={() => {
              setProgressivePlan(null); // Reset previous plan
              setAppState(AppState.PROGRESSIVE_MEMORY);
            }}
          />
        );

      case AppState.INPUT:
        return (
          <div className="animate-fade-in-up">
            <button 
              onClick={() => setAppState(AppState.DASHBOARD)} 
              className="mb-4 text-slate-500 hover:text-indigo-600 flex items-center gap-1 font-medium text-sm"
            >
              ← Back to Dashboard
            </button>
            <InputSection onSubmit={handleLessonGeneration} isLoading={false} />
          </div>
        );
      
      case AppState.GENERATING_PLAN:
        return (
          <div className="flex flex-col items-center justify-center h-[60vh] space-y-6 text-center animate-pulse">
            <div className="text-6xl">📝</div>
            <h2 className="text-2xl font-bold text-indigo-900">Designing the Legacy Plan...</h2>
            <p className="text-slate-500 max-w-md">Applying the SB7 Framework and aligning cultural context. Analyzing your past lessons to suggest dynamic improvements...</p>
          </div>
        );

      case AppState.GENERATING_EXTRAS:
        return (
          <div className="flex flex-col items-center justify-center h-[60vh] space-y-6 text-center animate-pulse">
            <div className="text-6xl">🛠️</div>
            <h2 className="text-2xl font-bold text-teal-800">Building Your Toolkit...</h2>
            <p className="text-slate-500 max-w-md">Generating slide deck, guided notes, rubrics, and assessments.</p>
          </div>
        );

      case AppState.VIEWING:
        return (
          <div className="animate-fade-in-up">
            <div className="mb-6 flex justify-between items-center">
              <button 
                onClick={() => setAppState(AppState.DASHBOARD)} 
                className="text-slate-500 hover:text-indigo-600 flex items-center gap-1 font-medium text-sm transition-colors"
              >
                ← Back to Dashboard
              </button>
            </div>
            <ArtifactViewer 
              artifacts={artifacts} 
              onUploadTranscript={() => setAppState(AppState.FEEDBACK)} 
              onSave={handleSaveLesson}
            />
          </div>
        );

      case AppState.FEEDBACK:
        return (
          <div className="animate-fade-in-up">
             <TranscriptFeedback
               lessonPlan={artifacts.lessonPlan}
               onBack={() => setAppState(AppState.VIEWING)}
             />
          </div>
        );

      case AppState.PROGRESSIVE_MEMORY:
        return (
          <div className="animate-fade-in-up">
            <ProgressiveMemory
              onGenerate={handleProgressiveMemoryGeneration}
              onBack={() => setAppState(AppState.DASHBOARD)}
              generatedPlan={progressivePlan}
              isGenerating={false}
            />
          </div>
        );

      case AppState.GENERATING_PROGRESSIVE:
        return (
          <div className="flex flex-col items-center justify-center h-[60vh] space-y-6 text-center animate-pulse">
            <div className="text-6xl">🎯</div>
            <h2 className="text-2xl font-bold text-orange-600">Analyzing Your Class...</h2>
            <p className="text-slate-500 max-w-md">
              Comparing yesterday's plan with today's reality.
              Building tomorrow's lesson with progressive memory...
            </p>
            <div className="flex gap-2 text-xs text-slate-400">
              <span>⚡ Reading previous lesson</span>
              <span>→</span>
              <span>🔍 Analyzing gaps</span>
              <span>→</span>
              <span>✨ Creating tomorrow's plan</span>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      {/* Navbar */}
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-20">
            <div className="flex items-center gap-4 cursor-pointer" onClick={() => { if(getUserProfile() && appState !== AppState.API_KEY_SELECTION) setAppState(AppState.DASHBOARD) }}>
               {/* Logo Area */}
               <div className="relative group">
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 text-[0.6rem] font-bold tracking-wider text-yellow-600 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity">
                    AI FOR EDUCATORS
                  </div>
                  <div className="flex items-center justify-center w-12 h-12 bg-black rounded-lg transform -rotate-3 border-2 border-yellow-400 shadow-[2px_2px_0px_0px_rgba(250,204,21,1)]">
                    <span className="text-yellow-400 font-black text-xl italic">TT</span>
                  </div>
               </div>
               
               <div className="flex flex-col justify-center">
                  <span className="text-[0.65rem] font-bold tracking-[0.2em] text-slate-500 uppercase mb-0.5 ml-1">AI For Educators</span>
                  <div className="font-black text-2xl tracking-tighter italic leading-none transform -skew-x-3 text-slate-900">
                    TEACH <span className="text-transparent bg-clip-text bg-gradient-to-r from-yellow-500 to-yellow-600" style={{ textShadow: '2px 2px 0px rgba(0,0,0,0.1)' }}>TRANSFORMATIONS</span>
                  </div>
               </div>
            </div>
            
            <div className="flex items-center gap-3">
              {appState !== AppState.API_KEY_SELECTION && appState !== AppState.PROFILE_CREATION && (
                 <>
                   <button 
                    onClick={() => setAppState(AppState.PROFILE_CREATION)}
                    className="text-sm font-medium text-slate-600 hover:text-indigo-600"
                   >
                     My Profile
                   </button>
                   {window.aistudio?.openSelectKey && (
                     <button 
                       onClick={handleChangeKey}
                       className="text-xs border border-slate-300 rounded px-2 py-1 text-slate-500 hover:text-slate-800 hover:border-slate-400 transition-colors"
                       title="Change API Key"
                     >
                       🔑 Change Key
                     </button>
                   )}
                 </>
              )}
              <span className="text-xs font-bold bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full border border-yellow-200 shadow-sm">
                BETA
              </span>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {renderContent()}
      </main>
    </div>
  );
};

export default App;