import React, { useState } from 'react';
import { LessonRequest } from '../types';
import Button from './Button';

interface InputSectionProps {
  onSubmit: (data: LessonRequest) => void;
  isLoading: boolean;
}

const InputSection: React.FC<InputSectionProps> = ({ onSubmit, isLoading }) => {
  const [formData, setFormData] = useState<LessonRequest>({
    subject: '',
    gradeLevel: '',
    topic: '',
    culturalContext: '',
    standards: ''
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  // Dark theme input classes for white text
  const inputClasses = "w-full px-4 py-3 rounded-lg border border-slate-600 bg-slate-800 text-white placeholder-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/50 outline-none transition-all";
  const labelClasses = "block text-sm font-semibold text-slate-700";

  return (
    <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-100">
      <div className="bg-gradient-to-r from-indigo-900 via-purple-900 to-indigo-900 p-8 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10">
            <svg width="100" height="100" viewBox="0 0 24 24" fill="white"><path d="M12 2L2 7l10 5 10-5-10-5zm0 9l2.5-1.25L12 8.5l-2.5 1.25L12 11zm0 2.5l-5-2.5-5 2.5L12 22l10-8.5-5-2.5-5 2.5z"/></svg>
        </div>
        <h2 className="text-3xl font-bold mb-2 tracking-tight">Plan Your Legacy</h2>
        <p className="opacity-90 font-light">"Teaching is a ministry, not just a contract." Let's build something transformational.</p>
      </div>
      
      <form onSubmit={handleSubmit} className="p-8 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className={labelClasses}>Subject</label>
            <select 
              name="subject" 
              required
              className={inputClasses}
              value={formData.subject}
              onChange={handleChange}
            >
              <option value="" className="bg-slate-800 text-slate-400">Select Subject</option>
              <option value="Mathematics">Mathematics</option>
              <option value="Science">Science</option>
              <option value="English Language Arts">English Language Arts</option>
              <option value="Social Studies">Social Studies</option>
              <option value="Art">Art</option>
              <option value="Music">Music</option>
              <option value="Computer Science">Computer Science</option>
              <option value="Foreign Language">Foreign Language</option>
            </select>
          </div>

          <div className="space-y-2">
            <label className={labelClasses}>Grade Level</label>
            <input 
              type="text" 
              name="gradeLevel"
              required
              placeholder="e.g. 5th Grade, High School Biology"
              className={inputClasses}
              value={formData.gradeLevel}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="space-y-2">
          <label className={labelClasses}>Lesson Topic (The Villain/Problem)</label>
          <input 
            type="text" 
            name="topic"
            required
            placeholder="e.g. The Water Cycle, Fractions, The Great Depression"
            className={inputClasses}
            value={formData.topic}
            onChange={handleChange}
          />
        </div>

        <div className="space-y-2">
          <label className={labelClasses}>
            Student Demographics & Cultural Context (The Heroes)
            <span className="ml-2 text-xs font-normal text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded-full border border-indigo-200">Critical</span>
          </label>
          <textarea 
            name="culturalContext"
            required
            rows={3}
            placeholder="Describe your students. What's their vibe? Urban setting? ESL? Hip-hop interest? Specific challenges? We need this to make it REAL."
            className={inputClasses}
            value={formData.culturalContext}
            onChange={handleChange}
          />
        </div>

        <div className="space-y-2">
          <label className={labelClasses}>Standards (Optional)</label>
          <input 
            type="text" 
            name="standards"
            placeholder="e.g. CCSS.MATH.CONTENT.5.NF.A.1"
            className={inputClasses}
            value={formData.standards}
            onChange={handleChange}
          />
        </div>

        <div className="pt-4 flex justify-end">
          <Button type="submit" isLoading={isLoading} className="w-full md:w-auto text-lg px-8 py-3 bg-indigo-900 hover:bg-indigo-800 text-white shadow-xl hover:shadow-2xl transition-all transform hover:-translate-y-1">
            Generate Transformation
          </Button>
        </div>
      </form>
    </div>
  );
};

export default InputSection;