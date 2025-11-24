import React, { useState, useRef } from 'react';
import Button from './Button';
import { FeedbackResult } from '../types';
import { analyzeTranscript, transcribeAudio } from '../services/geminiService';

interface TranscriptFeedbackProps {
  lessonPlan: string;
  onBack: () => void;
}

const TranscriptFeedback: React.FC<TranscriptFeedbackProps> = ({ lessonPlan, onBack }) => {
  const [transcript, setTranscript] = useState('');
  const [feedback, setFeedback] = useState<FeedbackResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState('');
  
  // Audio Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setTranscript(event.target?.result as string);
      };
      reader.readAsText(file);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = async () => {
        const mimeType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunks, { type: mimeType });
        // Stop tracks
        stream.getTracks().forEach(track => track.stop());
        
        await handleTranscription(blob, mimeType);
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setError('');
    } catch (err) {
      console.error("Error accessing microphone:", err);
      setError("Could not access microphone. Please check permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        // Result is data:audio/xyz;base64,.....
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  const handleTranscription = async (audioBlob: Blob, mimeType: string) => {
    setIsTranscribing(true);
    try {
      const base64 = await blobToBase64(audioBlob);
      const text = await transcribeAudio(base64, mimeType);
      setTranscript(prev => (prev ? prev + '\n\n' : '') + text);
    } catch (err) {
      setError("Failed to transcribe audio. Please try again.");
    } finally {
      setIsTranscribing(false);
    }
  };

  const handleAnalyze = async () => {
    if (!transcript.trim()) {
      setError('Please provide a transcript first.');
      return;
    }
    
    setIsAnalyzing(true);
    setError('');
    
    try {
      const result = await analyzeTranscript(transcript, lessonPlan);
      setFeedback(result);
    } catch (err) {
      setError('Failed to analyze transcript. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden">
      <div className="p-6 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <span className="text-2xl">🎙️</span> Class Feedback Coach
        </h2>
        <Button variant="outline" onClick={onBack} size="sm">
          Back to Plan
        </Button>
      </div>

      <div className="p-8">
        {!feedback ? (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="text-center space-y-2 mb-8">
              <h3 className="text-lg font-semibold text-slate-900">Record or Upload Class Audio</h3>
              <p className="text-slate-500">
                Record your class live or paste a transcript. Our AI will analyze your teaching against the lesson plan.
              </p>
            </div>

            {/* Recording Interface */}
            <div className="flex flex-col items-center justify-center p-6 bg-slate-50 border border-slate-200 rounded-xl mb-6">
               {isTranscribing ? (
                 <div className="flex flex-col items-center animate-pulse">
                   <div className="h-12 w-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mb-3"></div>
                   <p className="text-indigo-700 font-medium">Transcribing audio...</p>
                 </div>
               ) : (
                 <>
                   {!isRecording ? (
                     <button 
                       onClick={startRecording}
                       className="group relative flex items-center justify-center w-20 h-20 rounded-full bg-red-100 hover:bg-red-200 transition-all shadow-md"
                     >
                       <div className="absolute w-16 h-16 rounded-full bg-red-500 group-hover:scale-110 transition-transform flex items-center justify-center shadow-lg">
                         <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                         </svg>
                       </div>
                     </button>
                   ) : (
                     <div className="flex flex-col items-center gap-4">
                        <div className="flex items-center gap-2 text-red-600 font-bold animate-pulse">
                          <div className="w-3 h-3 bg-red-600 rounded-full"></div>
                          Recording...
                        </div>
                        <button 
                          onClick={stopRecording}
                          className="px-6 py-2 bg-slate-800 text-white rounded-full font-medium hover:bg-slate-900 transition-colors shadow-lg"
                        >
                          Stop & Transcribe
                        </button>
                     </div>
                   )}
                   {!isRecording && <p className="mt-3 text-sm text-slate-500">Tap to start recording your lesson</p>}
                 </>
               )}
            </div>

            <div className="space-y-4">
               <div className="relative">
                 <div className="absolute inset-0 flex items-center">
                   <div className="w-full border-t border-slate-200"></div>
                 </div>
                 <div className="relative flex justify-center text-sm">
                   <span className="px-2 bg-white text-slate-500">Or edit / upload transcript</span>
                 </div>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="border border-dashed border-slate-300 rounded-lg p-3 text-center bg-slate-50 hover:bg-slate-100 transition-colors">
                    <input 
                      type="file" 
                      accept=".txt,.md"
                      onChange={handleFileUpload}
                      className="hidden"
                      id="file-upload"
                    />
                    <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center">
                      <span className="text-2xl mb-1">📄</span>
                      <span className="text-xs text-indigo-600 font-semibold">Upload .txt File</span>
                    </label>
                 </div>
               </div>

               <textarea
                 value={transcript}
                 onChange={(e) => setTranscript(e.target.value)}
                 className="w-full h-48 p-4 rounded-lg border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-sm font-mono"
                 placeholder="Transcript text will appear here..."
               />

               {error && <p className="text-red-500 text-sm text-center">{error}</p>}

               <Button 
                 onClick={handleAnalyze} 
                 isLoading={isAnalyzing} 
                 className="w-full py-4 text-lg"
                 disabled={!transcript || isTranscribing || isRecording}
               >
                 Get Feedback
               </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-8 animate-fade-in">
             {/* Score Card */}
             <div className="flex items-center justify-between bg-gradient-to-r from-slate-800 to-slate-900 text-white p-6 rounded-xl shadow-lg">
                <div>
                  <h3 className="text-lg opacity-80 mb-1">Overall Effectiveness Score</h3>
                  <div className="text-sm opacity-60">Based on objective alignment & engagement</div>
                </div>
                <div className="text-5xl font-bold text-teal-400">{feedback.score}/100</div>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Strengths */}
                <div className="bg-emerald-50 border border-emerald-100 p-6 rounded-xl">
                  <h4 className="text-emerald-800 font-bold mb-4 flex items-center gap-2">
                    <span>💪</span> Strengths
                  </h4>
                  <ul className="space-y-2">
                    {feedback.strengths.map((s, i) => (
                      <li key={i} className="flex items-start gap-2 text-emerald-900 text-sm">
                        <span className="mt-1 text-emerald-500">✓</span> {s}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Improvements */}
                <div className="bg-orange-50 border border-orange-100 p-6 rounded-xl">
                  <h4 className="text-orange-800 font-bold mb-4 flex items-center gap-2">
                    <span>📈</span> Areas for Growth
                  </h4>
                  <ul className="space-y-2">
                    {feedback.areasForImprovement.map((s, i) => (
                      <li key={i} className="flex items-start gap-2 text-orange-900 text-sm">
                        <span className="mt-1 text-orange-500">→</span> {s}
                      </li>
                    ))}
                  </ul>
                </div>
             </div>

             {/* Cultural Responsiveness */}
             <div className="bg-indigo-50 border border-indigo-100 p-6 rounded-xl">
                <h4 className="text-indigo-800 font-bold mb-3 flex items-center gap-2">
                   <span>🌍</span> Cultural Responsiveness Analysis
                </h4>
                <p className="text-indigo-900 leading-relaxed">
                  {feedback.culturalResponsivenessAnalysis}
                </p>
             </div>

             {/* General Summary */}
             <div className="bg-slate-50 border border-slate-200 p-6 rounded-xl">
                <h4 className="text-slate-800 font-bold mb-3">Coach's Summary</h4>
                <p className="text-slate-700 leading-relaxed">
                  {feedback.generalFeedback}
                </p>
             </div>

             <div className="flex justify-center pt-4">
               <Button onClick={() => setFeedback(null)} variant="secondary">
                 Analyze Another Transcript
               </Button>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TranscriptFeedback;