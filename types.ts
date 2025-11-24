export interface LessonRequest {
  subject: string;
  gradeLevel: string;
  topic: string;
  culturalContext: string;
  standards?: string;
}

export interface Slide {
  title: string;
  bulletPoints: string[];
  visualIdea: string;
  speakerNotes: string;
}

export interface LessonArtifacts {
  lessonPlan: string;
  teacherNotes: string;
  studentNotes: string;
  assessment: string;
  rubric: string;
  slideDeck: Slide[]; // Changed from string to structured array
  visualAids: string[]; // Array of base64 image strings
}

export interface UserProfile {
  username: string;
  firstName: string;
  lastName: string;
  email: string;
  dateOfBirth: string;
  bio?: string; // Optional teaching philosophy
}

export interface SavedLesson {
  id: string;
  dateCreated: string;
  request: LessonRequest;
  artifacts: LessonArtifacts;
  summary: string; // Brief AI summary for the dashboard
}

export enum AppState {
  API_KEY_SELECTION = 'API_KEY_SELECTION',
  PROFILE_CREATION = 'PROFILE_CREATION',
  DASHBOARD = 'DASHBOARD',
  INPUT = 'INPUT',
  GENERATING_PLAN = 'GENERATING_PLAN',
  GENERATING_EXTRAS = 'GENERATING_EXTRAS',
  VIEWING = 'VIEWING',
  FEEDBACK = 'FEEDBACK',
}

export type ArtifactType = 'lessonPlan' | 'teacherNotes' | 'studentNotes' | 'assessment' | 'rubric' | 'slideDeck' | 'visualAids';

export interface FeedbackResult {
  score: number;
  strengths: string[];
  areasForImprovement: string[];
  culturalResponsivenessAnalysis: string;
  generalFeedback: string;
}
