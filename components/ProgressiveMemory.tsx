import React, { useState, useRef, useEffect } from 'react';
import { ProgressiveLessonPlan, TranscriptUpload } from '../types';
import Button from './Button';
import { parseTranscriptFile, audioFileToBase64, validateFileSize, validateAudioFile } from '../services/fileParsingService';
import { transcribeAudio } from '../services/geminiService';
import MarkdownViewer from './MarkdownViewer';

interface ProgressiveMemoryProps {
  onGenerate: (transcript: string) => void;
  onBack: () => void;
  generatedPlan?: ProgressiveLessonPlan | null;
  isGenerating: boolean;
}

const ProgressiveMemory: React.FC<ProgressiveMemoryProps> = ({
  onGenerate,
  onBack,
  generatedPlan,
  isGenerating,
}) => {
  const [transcriptText, setTranscriptText] = useState('');
  const [uploadMethod, setUploadMethod] = useState<'text' | 'file' | 'audio'>('text');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    };
  }, []);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setIsProcessingFile(true);

    try {
      // Validate file size
      if (!validateFileSize(file, 10)) {
        throw new Error('File size must be less than 10MB');
      }

      const parsed = await parseTranscriptFile(file);
      setTranscriptText(parsed.text);
      setUploadMethod('file');
    } catch (err: any) {
      setError(err.message || 'Failed to process file');
    } finally {
      setIsProcessingFile(false);
    }
  };

  const startRecording = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/mp3' });
        await processAudioRecording(audioBlob);

        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      // Start timer
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err: any) {
      setError('Failed to access microphone. Please check permissions.');
      console.error('Recording error:', err);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);

      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
    }
  };

  const processAudioRecording = async (audioBlob: Blob) => {
    setIsProcessingFile(true);
    setError(null);

    try {
      // Convert to File for consistency
      const audioFile = new File([audioBlob], 'recording.mp3', { type: 'audio/mp3' });
      const base64Audio = await audioFileToBase64(audioFile);

      // Transcribe using Gemini
      const transcript = await transcribeAudio(base64Audio, 'audio/mp3');
      setTranscriptText(transcript);
      setUploadMethod('audio');
    } catch (err: any) {
      setError('Failed to transcribe audio. Please try again.');
      console.error('Transcription error:', err);
    } finally {
      setIsProcessingFile(false);
    }
  };

  const handleSubmit = () => {
    if (transcriptText.trim().length === 0) {
      setError('Please provide a transcript before generating the lesson plan');
      return;
    }
    onGenerate(transcriptText);
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (generatedPlan) {
    return (
      <div className="max-w-5xl mx-auto">
        <div className="mb-6 flex justify-between items-center">
          <h1 className="text-3xl font-black text-indigo-900">Your Progressive Lesson Plan</h1>
          <Button onClick={onBack} variant="secondary">
            Create Another
          </Button>
        </div>

        <div className="bg-white rounded-lg shadow-lg p-8 space-y-8">
          <div className="border-l-4 border-yellow-500 pl-6">
            <h2 className="text-2xl font-bold text-slate-800 mb-4">Observation</h2>
            <MarkdownViewer content={generatedPlan.observation} />
          </div>

          <div className="border-l-4 border-indigo-500 pl-6">
            <h2 className="text-2xl font-bold text-slate-800 mb-4">The Pivot</h2>
            <MarkdownViewer content={generatedPlan.pivot} />
          </div>

          <div className="border-l-4 border-teal-500 pl-6">
            <h2 className="text-2xl font-bold text-slate-800 mb-4">Tomorrow's Plan</h2>
            <MarkdownViewer content={generatedPlan.tomorrowsPlan} />
          </div>

          <div className="bg-slate-100 rounded-lg p-6 text-center">
            <p className="text-lg font-bold text-slate-700 italic">
              "Teamwork makes the dream work." - AI.G
            </p>
          </div>

          {generatedPlan.googleDocId && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <p className="text-green-800 font-medium">
                ✓ Lesson plan saved to Google Drive
              </p>
              <a
                href={`https://docs.google.com/document/d/${generatedPlan.googleDocId}`}
                target="_blank"
                rel="noreferrer"
                className="text-green-600 underline hover:text-green-700"
              >
                View in Google Docs
              </a>
            </div>
          )}

          <div className="flex gap-3">
            <Button onClick={() => window.print()} variant="secondary" className="flex-1">
              Print Plan
            </Button>
            <Button
              onClick={() => {
                const text = `OBSERVATION:\n${generatedPlan.observation}\n\nTHE PIVOT:\n${generatedPlan.pivot}\n\nTOMORROW'S PLAN:\n${generatedPlan.tomorrowsPlan}`;
                navigator.clipboard.writeText(text);
                alert('Copied to clipboard!');
              }}
              variant="secondary"
              className="flex-1"
            >
              Copy to Clipboard
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <button
          onClick={onBack}
          className="text-slate-500 hover:text-indigo-600 flex items-center gap-1 font-medium text-sm"
        >
          ← Back to Dashboard
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-lg p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-black text-indigo-900 mb-2">
            Progressive Memory
          </h1>
          <p className="text-lg text-slate-600">
            The 15-Minute Teacher Reset: Upload your class transcript and get tomorrow's lesson plan
          </p>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800 font-medium">{error}</p>
          </div>
        )}

        <div className="space-y-6">
          {/* Upload Method Selection */}
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-3">
              How do you want to provide today's class transcript?
            </label>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <button
                onClick={() => setUploadMethod('text')}
                className={`p-4 border-2 rounded-lg transition-all ${
                  uploadMethod === 'text'
                    ? 'border-indigo-600 bg-indigo-50'
                    : 'border-slate-200 hover:border-indigo-300'
                }`}
              >
                <div className="text-3xl mb-2">📝</div>
                <div className="font-bold text-slate-800">Type/Paste Text</div>
                <div className="text-xs text-slate-500 mt-1">Manual entry</div>
              </button>

              <button
                onClick={() => {
                  setUploadMethod('file');
                  fileInputRef.current?.click();
                }}
                disabled={isProcessingFile}
                className={`p-4 border-2 rounded-lg transition-all ${
                  uploadMethod === 'file'
                    ? 'border-indigo-600 bg-indigo-50'
                    : 'border-slate-200 hover:border-indigo-300'
                }`}
              >
                <div className="text-3xl mb-2">📄</div>
                <div className="font-bold text-slate-800">Upload File</div>
                <div className="text-xs text-slate-500 mt-1">PDF or Text</div>
              </button>

              <button
                onClick={() => setUploadMethod('audio')}
                className={`p-4 border-2 rounded-lg transition-all ${
                  uploadMethod === 'audio'
                    ? 'border-indigo-600 bg-indigo-50'
                    : 'border-slate-200 hover:border-indigo-300'
                }`}
              >
                <div className="text-3xl mb-2">🎤</div>
                <div className="font-bold text-slate-800">Record Audio</div>
                <div className="text-xs text-slate-500 mt-1">Live recording</div>
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.pdf"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>

          {/* Content Input Area */}
          {uploadMethod === 'text' && (
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Paste Your Class Transcript
              </label>
              <textarea
                value={transcriptText}
                onChange={(e) => setTranscriptText(e.target.value)}
                placeholder="Enter or paste the transcript of today's lesson here..."
                className="w-full h-64 p-4 border-2 border-slate-200 rounded-lg focus:border-indigo-600 focus:outline-none resize-none"
              />
              <div className="mt-2 text-sm text-slate-500">
                {transcriptText.length} characters
              </div>
            </div>
          )}

          {uploadMethod === 'audio' && (
            <div className="bg-slate-50 rounded-lg p-6 text-center">
              {!isRecording && !transcriptText && (
                <>
                  <div className="text-5xl mb-4">🎤</div>
                  <p className="text-slate-700 mb-4">
                    Click the button below to start recording your class
                  </p>
                  <Button onClick={startRecording} size="lg">
                    Start Recording
                  </Button>
                </>
              )}

              {isRecording && (
                <>
                  <div className="text-5xl mb-4 animate-pulse">🔴</div>
                  <p className="text-xl font-bold text-red-600 mb-2">Recording...</p>
                  <p className="text-3xl font-mono text-slate-800 mb-4">
                    {formatTime(recordingTime)}
                  </p>
                  <Button onClick={stopRecording} variant="secondary" size="lg">
                    Stop Recording
                  </Button>
                </>
              )}

              {transcriptText && !isRecording && (
                <>
                  <div className="text-5xl mb-4">✅</div>
                  <p className="text-slate-700 mb-4">
                    Recording transcribed successfully!
                  </p>
                  <div className="bg-white rounded-lg p-4 max-h-48 overflow-y-auto text-left">
                    <p className="text-sm text-slate-600">{transcriptText.slice(0, 500)}...</p>
                  </div>
                  <Button
                    onClick={() => {
                      setTranscriptText('');
                      setRecordingTime(0);
                    }}
                    variant="secondary"
                    className="mt-4"
                  >
                    Record Again
                  </Button>
                </>
              )}

              {isProcessingFile && (
                <div className="mt-4">
                  <div className="animate-spin text-4xl mb-2">⚙️</div>
                  <p className="text-slate-600">Transcribing audio...</p>
                </div>
              )}
            </div>
          )}

          {uploadMethod === 'file' && transcriptText && (
            <div className="bg-slate-50 rounded-lg p-4">
              <div className="flex justify-between items-center mb-2">
                <p className="text-sm font-bold text-slate-700">File uploaded successfully</p>
                <button
                  onClick={() => setTranscriptText('')}
                  className="text-sm text-red-600 hover:text-red-700"
                >
                  Clear
                </button>
              </div>
              <div className="bg-white rounded p-3 max-h-32 overflow-y-auto">
                <p className="text-sm text-slate-600">{transcriptText.slice(0, 300)}...</p>
              </div>
            </div>
          )}

          {isProcessingFile && uploadMethod === 'file' && (
            <div className="text-center py-8">
              <div className="animate-spin text-4xl mb-2">⚙️</div>
              <p className="text-slate-600">Processing file...</p>
            </div>
          )}

          {/* Generate Button */}
          <div className="pt-6 border-t">
            <Button
              onClick={handleSubmit}
              disabled={!transcriptText || isGenerating || isProcessingFile}
              size="lg"
              className="w-full"
            >
              {isGenerating ? 'Generating Your Reset Plan...' : 'Generate Tomorrow\'s Lesson Plan'}
            </Button>
            <p className="text-center text-sm text-slate-500 mt-3">
              The AI will analyze today's class and create a seamless plan for tomorrow
            </p>
          </div>
        </div>
      </div>

      {/* Info Section */}
      <div className="mt-8 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-lg p-6 border border-yellow-200">
        <h3 className="text-lg font-bold text-slate-800 mb-3">How Progressive Memory Works</h3>
        <ul className="space-y-2 text-sm text-slate-700">
          <li className="flex items-start gap-2">
            <span className="text-yellow-600 font-bold">1.</span>
            <span>The AI fetches your most recent lesson plan from Google Drive</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-yellow-600 font-bold">2.</span>
            <span>It compares what you planned vs. what actually happened (the transcript)</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-yellow-600 font-bold">3.</span>
            <span>It identifies gaps, wins, and moments where students may have struggled</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-yellow-600 font-bold">4.</span>
            <span>It generates a culturally-responsive plan that picks up exactly where you left off</span>
          </li>
        </ul>
      </div>
    </div>
  );
};

export default ProgressiveMemory;
