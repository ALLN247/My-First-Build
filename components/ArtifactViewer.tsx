import React, { useState } from 'react';
import { LessonArtifacts, ArtifactType, Slide } from '../types';
import MarkdownViewer from './MarkdownViewer';
import Button from './Button';
import PresentationView from './PresentationView';
import { generateVisualAid } from '../services/geminiService';

interface ArtifactViewerProps {
  artifacts: LessonArtifacts;
  onUploadTranscript: () => void;
  onSave?: () => void;
}

const ArtifactViewer: React.FC<ArtifactViewerProps> = ({ artifacts, onUploadTranscript, onSave }) => {
  const [activeTab, setActiveTab] = useState<ArtifactType>('lessonPlan');
  
  // Image Gen State
  const [imgPrompt, setImgPrompt] = useState('');
  const [imgSize, setImgSize] = useState<'1K' | '2K' | '4K'>('1K');
  const [isGeneratingImg, setIsGeneratingImg] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<string[]>(artifacts.visualAids || []);
  const [imgError, setImgError] = useState('');

  // Presentation State
  const [isPlayingPresentation, setIsPlayingPresentation] = useState(false);

  const tabs: { id: ArtifactType; label: string; icon: string }[] = [
    { id: 'lessonPlan', label: 'Lesson Plan (SB7)', icon: '📝' },
    { id: 'slideDeck', label: 'Slide Presentation', icon: '📽️' },
    { id: 'visualAids', label: 'Visual Aids', icon: '🎨' },
    { id: 'teacherNotes', label: 'Sub Emergency Plans', icon: '🆘' },
    { id: 'studentNotes', label: 'Guided Notes', icon: '🎓' },
    { id: 'assessment', label: 'Assessment', icon: '✍️' },
    { id: 'rubric', label: 'Rubric', icon: '📊' },
  ];

  const handleGenerateImage = async () => {
    if (!imgPrompt) return;
    setIsGeneratingImg(true);
    setImgError('');
    try {
      const base64 = await generateVisualAid(imgPrompt, imgSize);
      setGeneratedImages(prev => [base64, ...prev]);
      setImgPrompt('');
    } catch (e: any) {
      if (e.message === 'PERMISSION_DENIED') {
        setImgError('PERMISSION_DENIED');
      } else {
        setImgError('Failed to generate image. Please try again.');
      }
    } finally {
      setIsGeneratingImg(false);
    }
  };

  const handleSwitchKey = async () => {
    if (window.aistudio?.openSelectKey) {
      await window.aistudio.openSelectKey();
      setImgError(''); // clear error so they can try again
    }
  };

  const renderContent = () => {
    // 1. Slide Deck Tab
    if (activeTab === 'slideDeck') {
       const slides = Array.isArray(artifacts.slideDeck) ? artifacts.slideDeck : [];
       if (slides.length === 0) {
         return (
           <div className="text-center py-12 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
             <div className="text-4xl mb-4">🤷</div>
             <p className="text-slate-500">No slides were generated for this lesson.</p>
           </div>
         );
       }
       
       return (
        <div className="space-y-8 animate-fade-in">
          <div className="bg-gradient-to-br from-indigo-900 to-purple-800 rounded-2xl p-8 text-center text-white shadow-xl relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full bg-white opacity-5 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-white to-transparent"></div>
            <div className="relative z-10">
               <div className="text-6xl mb-4">📽️</div>
               <h2 className="text-3xl font-bold mb-2">Presentation Ready</h2>
               <p className="text-indigo-100 mb-8 max-w-lg mx-auto">
                 An interactive slide deck with {slides.length} slides, speaker notes, and visual concepts has been generated for your class.
               </p>
               <Button 
                 onClick={() => setIsPlayingPresentation(true)} 
                 className="bg-white text-indigo-900 hover:bg-indigo-50 border-none px-8 py-4 text-lg shadow-2xl hover:scale-105 transform transition-all"
               >
                 Launch Presentation
               </Button>
            </div>
          </div>

          <div>
             <h3 className="text-lg font-bold text-slate-800 mb-4">Slide Overview</h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4 opacity-75 hover:opacity-100 transition-opacity">
               {slides.map((slide, idx) => (
                  <div key={idx} className="bg-white border border-slate-200 p-5 rounded-lg shadow-sm">
                     <div className="flex justify-between items-start mb-2">
                       <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider bg-indigo-50 px-2 py-1 rounded">Slide {idx + 1}</span>
                     </div>
                     <h4 className="font-bold text-slate-900 mb-2">{slide.title}</h4>
                     <p className="text-xs text-slate-500 mb-2 italic">Visual Idea: {slide.visualIdea}</p>
                  </div>
               ))}
             </div>
          </div>
        </div>
       );
    }

    // 2. Visual Aids Tab
    if (activeTab === 'visualAids') {
      return (
        <div className="space-y-8 animate-fade-in">
           <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-6">
             <div className="flex justify-between items-start mb-4">
                <div>
                   <h3 className="text-lg font-bold text-indigo-900">Generate Class Visuals</h3>
                   <p className="text-sm text-indigo-700">Create custom AI images to include in your slides or handouts.</p>
                </div>
                <div className="text-3xl">🎨</div>
             </div>
             
             {imgError === 'PERMISSION_DENIED' ? (
               <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4 flex flex-col items-start gap-2 animate-pulse-fast">
                 <div className="flex items-center gap-2 text-red-700 font-bold">
                   <span>🚫</span> Permission Denied
                 </div>
                 <p className="text-sm text-red-600">
                   Your current API Key does not have access to the <strong>Gemini 3 Pro Image</strong> model. 
                   This usually means the project is not linked to a billing account.
                 </p>
                 <Button onClick={handleSwitchKey} variant="danger" size="sm" className="mt-2">
                   Switch API Key to Fix
                 </Button>
               </div>
             ) : (
               imgError && <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-4 border border-red-100">{imgError}</div>
             )}

             <div className="flex flex-col md:flex-row gap-3">
                <input 
                  type="text" 
                  value={imgPrompt}
                  onChange={(e) => setImgPrompt(e.target.value)}
                  placeholder="Describe an image (e.g. 'A futuristic sustainable city built on geometry concepts')"
                  className="flex-1 px-4 py-3 border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-slate-800"
                  disabled={isGeneratingImg}
                  onKeyDown={(e) => e.key === 'Enter' && handleGenerateImage()}
                />
                <div className="flex gap-2">
                    <select 
                      value={imgSize}
                      onChange={(e) => setImgSize(e.target.value as any)}
                      className="px-4 py-3 border border-indigo-200 rounded-lg bg-white text-slate-700"
                      disabled={isGeneratingImg}
                    >
                      <option value="1K">1K</option>
                      <option value="2K">2K</option>
                      <option value="4K">4K</option>
                    </select>
                    <Button onClick={handleGenerateImage} isLoading={isGeneratingImg} disabled={!imgPrompt || isGeneratingImg} className="whitespace-nowrap">
                      Generate Art
                    </Button>
                </div>
             </div>
           </div>

           {/* Gallery */}
           <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {generatedImages.map((img, idx) => (
                <div key={idx} className="rounded-xl overflow-hidden border border-slate-200 shadow-sm relative group bg-slate-100">
                  <img src={`data:image/png;base64,${img}`} alt="Generated Artifact" className="w-full h-auto object-cover" />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                    <a 
                      href={`data:image/png;base64,${img}`} 
                      download={`teach-transform-artifact-${idx}.png`}
                      className="bg-white text-indigo-900 px-4 py-2 rounded-full font-bold hover:bg-indigo-50 transition-colors shadow-lg flex items-center gap-2"
                    >
                      <span>⬇️</span> Download
                    </a>
                  </div>
                </div>
              ))}
              {generatedImages.length === 0 && !imgError && (
                <div className="col-span-full py-12 text-center text-slate-400 border-2 border-dashed border-slate-200 rounded-xl">
                  Generated images will appear here.
                </div>
              )}
           </div>
        </div>
      );
    }

    // Default: Markdown Content
    const contentMap: Partial<Record<ArtifactType, string>> = {
        lessonPlan: artifacts.lessonPlan,
        teacherNotes: artifacts.teacherNotes,
        studentNotes: artifacts.studentNotes,
        assessment: artifacts.assessment,
        rubric: artifacts.rubric
    };

    const content = contentMap[activeTab];
    return content ? <MarkdownViewer content={content} /> : <div>Content not available.</div>;
  };

  return (
    <>
      <div className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden min-h-[600px] flex flex-col">
        {/* Header Tabs */}
        <div className="border-b border-slate-200 overflow-x-auto">
          <div className="flex p-2 min-w-max">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium transition-all mx-1 ${
                  activeTab === tab.id 
                    ? 'bg-indigo-50 text-indigo-700 shadow-sm ring-1 ring-indigo-200' 
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <span className="text-lg">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Toolbar */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
            <h2 className="text-lg font-bold text-slate-800">
                {tabs.find(t => t.id === activeTab)?.label}
            </h2>
            <div className="flex gap-2">
                {activeTab === 'lessonPlan' && (
                    <Button onClick={onUploadTranscript} variant="secondary" size="sm">
                        🎙️ Analyze Feedback
                    </Button>
                )}
                {onSave && (
                    <Button onClick={onSave} variant="outline" size="sm">
                        💾 Save Lesson
                    </Button>
                )}
            </div>
        </div>

        {/* Content Area */}
        <div className="p-8 flex-1 bg-white overflow-y-auto">
           {renderContent()}
        </div>
      </div>

      {/* Fullscreen Presentation Overlay */}
      {isPlayingPresentation && Array.isArray(artifacts.slideDeck) && (
          <PresentationView 
              slides={artifacts.slideDeck} 
              onClose={() => setIsPlayingPresentation(false)} 
          />
      )}
    </>
  );
};

export default ArtifactViewer;