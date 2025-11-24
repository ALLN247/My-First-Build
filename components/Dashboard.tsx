import React, { useEffect, useState } from 'react';
import { UserProfile, SavedLesson } from '../types';
import { getSavedLessons, getUserProfile } from '../services/storageService';
import Button from './Button';

interface DashboardProps {
  onCreateNew: () => void;
  onEditProfile: () => void;
  onViewLesson: (lesson: SavedLesson) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ onCreateNew, onEditProfile, onViewLesson }) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [lessons, setLessons] = useState<SavedLesson[]>([]);

  useEffect(() => {
    setProfile(getUserProfile());
    setLessons(getSavedLessons());
  }, []);

  if (!profile) return null;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome Header */}
      <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-200 flex flex-col md:flex-row justify-between items-center gap-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">
            Welcome back, {profile.firstName}!
          </h1>
          <p className="text-slate-500 mt-2">
            You have created <span className="font-bold text-indigo-600">{lessons.length}</span> transformational lessons.
          </p>
          <div className="mt-4 flex gap-2">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
              @{profile.username}
            </span>
             <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-800">
              {profile.email}
            </span>
          </div>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={onEditProfile}>Edit Profile</Button>
          <Button onClick={onCreateNew}>+ New Lesson</Button>
        </div>
      </div>

      {/* Stats / Learning Arc */}
      {lessons.length > 0 && (
         <div className="bg-gradient-to-r from-indigo-900 to-purple-900 rounded-2xl p-6 text-white shadow-lg">
           <div className="flex items-start gap-4">
             <div className="text-4xl">🚀</div>
             <div>
               <h3 className="text-lg font-bold">AI Learning Arc Active</h3>
               <p className="text-indigo-200 text-sm mt-1">
                 Based on your last {Math.min(lessons.length, 5)} lessons, I am learning to suggest more dynamic activities tailored to your style. Keep building!
               </p>
             </div>
           </div>
         </div>
      )}

      {/* Saved Lessons Grid */}
      <div>
        <h2 className="text-xl font-bold text-slate-800 mb-4">Your Lesson Library</h2>
        {lessons.length === 0 ? (
          <div className="text-center py-12 bg-slate-50 rounded-xl border border-dashed border-slate-300">
            <p className="text-slate-500 mb-4">No lessons saved yet.</p>
            <Button onClick={onCreateNew}>Create Your First Lesson</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {lessons.map((lesson) => (
              <div 
                key={lesson.id} 
                className="bg-white rounded-xl border border-slate-200 p-6 hover:shadow-md transition-shadow cursor-pointer flex flex-col h-full"
                onClick={() => onViewLesson(lesson)}
              >
                <div className="flex justify-between items-start mb-3">
                   <span className="px-2 py-1 bg-indigo-50 text-indigo-700 text-xs font-bold rounded uppercase tracking-wide">
                     {lesson.request.subject}
                   </span>
                   <span className="text-xs text-slate-400">
                     {new Date(lesson.dateCreated).toLocaleDateString()}
                   </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2 line-clamp-2">
                  {lesson.request.topic}
                </h3>
                <p className="text-slate-500 text-sm mb-4 line-clamp-3 flex-grow">
                  {lesson.summary || "No summary available."}
                </p>
                <div className="pt-4 border-t border-slate-100 mt-auto flex justify-between items-center text-sm">
                   <span className="text-slate-600 font-medium">{lesson.request.gradeLevel}</span>
                   <span className="text-indigo-600 font-medium hover:underline">View Artifacts →</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
