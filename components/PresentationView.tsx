import React, { useState, useEffect } from 'react';
import { Slide } from '../types';
import Button from './Button';

interface PresentationViewProps {
  slides: Slide[];
  onClose: () => void;
}

const PresentationView: React.FC<PresentationViewProps> = ({ slides, onClose }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showNotes, setShowNotes] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'Space') {
        nextSlide();
      } else if (e.key === 'ArrowLeft') {
        prevSlide();
      } else if (e.key === 'Escape') {
        if (isFullscreen) {
            document.exitFullscreen().catch(console.error);
        } else {
            onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, slides.length, isFullscreen]);

  const currentSlide = slides[currentIndex];

  const nextSlide = () => {
    if (currentIndex < slides.length - 1) setCurrentIndex(prev => prev + 1);
  };

  const prevSlide = () => {
    if (currentIndex > 0) setCurrentIndex(prev => prev - 1);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false));
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900 text-white flex flex-col transition-all duration-300">
      {/* Top Bar (Controls) */}
      <div className="bg-slate-800 p-4 flex justify-between items-center shadow-md">
        <div className="flex items-center gap-4">
           <span className="font-bold text-slate-300">Slide {currentIndex + 1} / {slides.length}</span>
           <div className="w-px h-6 bg-slate-600"></div>
           <label className="flex items-center gap-2 cursor-pointer select-none">
             <div className={`w-10 h-6 rounded-full p-1 transition-colors ${showNotes ? 'bg-indigo-600' : 'bg-slate-600'}`}>
                <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${showNotes ? 'translate-x-4' : ''}`}></div>
             </div>
             <input type="checkbox" checked={showNotes} onChange={() => setShowNotes(!showNotes)} className="hidden" />
             <span className="text-sm font-medium text-slate-300">Speaker Mode</span>
           </label>
        </div>
        <div className="flex gap-2">
            <Button variant="secondary" onClick={toggleFullscreen} size="sm">
                {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            </Button>
            <Button variant="danger" onClick={onClose} size="sm">
                Close Presentation
            </Button>
        </div>
      </div>

      {/* Main Slide Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Slide Canvas */}
        <div className={`flex-1 flex items-center justify-center p-8 bg-black relative transition-all ${showNotes ? 'w-2/3' : 'w-full'}`}>
            <div className="bg-white text-slate-900 w-full max-w-5xl aspect-video rounded-xl shadow-2xl p-12 flex flex-col relative overflow-hidden">
                {/* Decorative Elements */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-400 opacity-20 rounded-bl-full"></div>
                <div className="absolute bottom-0 left-0 w-24 h-24 bg-indigo-600 opacity-10 rounded-tr-full"></div>
                
                {/* Slide Content */}
                <div className="relative z-10 flex-1 flex flex-col">
                    <h1 className="text-5xl font-extrabold text-indigo-900 mb-8 border-l-8 border-yellow-400 pl-6 leading-tight">
                        {currentSlide.title}
                    </h1>
                    
                    <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                        <ul className="space-y-6">
                            {currentSlide.bulletPoints.map((point, idx) => (
                                <li key={idx} className="flex items-start text-2xl font-medium text-slate-700">
                                    <span className="text-yellow-500 mr-4 mt-1">➤</span>
                                    {point}
                                </li>
                            ))}
                        </ul>
                        {/* Visual Placeholder */}
                        <div className="bg-slate-100 rounded-lg border-2 border-dashed border-slate-300 h-full min-h-[200px] flex flex-col items-center justify-center p-6 text-center">
                             <div className="text-4xl mb-2">🖼️</div>
                             <p className="text-slate-500 text-sm font-semibold uppercase tracking-wider mb-2">Visual Concept</p>
                             <p className="text-slate-600 italic">"{currentSlide.visualIdea}"</p>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="mt-auto pt-8 flex justify-between text-slate-400 text-sm font-medium border-t border-slate-100">
                    <span>Teach Transformations</span>
                    <span>{currentIndex + 1}</span>
                </div>
            </div>
        </div>

        {/* Speaker Notes Sidebar */}
        {showNotes && (
            <div className="w-1/3 bg-slate-800 border-l border-slate-700 p-8 overflow-y-auto animate-fade-in-right">
                <h3 className="text-indigo-300 font-bold uppercase tracking-wider mb-4 text-sm">Speaker Notes</h3>
                <div className="prose prose-invert prose-lg">
                    <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">
                        {currentSlide.speakerNotes}
                    </p>
                </div>
                <div className="mt-8 pt-8 border-t border-slate-700">
                    <h4 className="text-slate-400 text-xs font-bold uppercase mb-2">Visual Prompt Idea</h4>
                    <p className="text-slate-500 text-sm">{currentSlide.visualIdea}</p>
                </div>
            </div>
        )}
      </div>

      {/* Bottom Nav Bar */}
      <div className="bg-slate-800 p-4 border-t border-slate-700 flex justify-center gap-8">
          <button 
             onClick={prevSlide} 
             disabled={currentIndex === 0}
             className="flex items-center gap-2 px-6 py-3 rounded-full bg-slate-700 hover:bg-slate-600 disabled:opacity-30 disabled:cursor-not-allowed transition-all font-bold tracking-wide"
          >
             ← Previous
          </button>
          <button 
             onClick={nextSlide} 
             disabled={currentIndex === slides.length - 1}
             className="flex items-center gap-2 px-6 py-3 rounded-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 disabled:cursor-not-allowed transition-all font-bold tracking-wide"
          >
             Next →
          </button>
      </div>
    </div>
  );
};

export default PresentationView;
