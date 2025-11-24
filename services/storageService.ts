import { UserProfile, SavedLesson } from '../types';

const PROFILE_KEY = 'tt_user_profile';
const LESSONS_KEY = 'tt_saved_lessons';

// --- Validation Logic ---

export const validateProfile = (profile: UserProfile): { isValid: boolean; errors: Partial<UserProfile> } => {
  const errors: Partial<UserProfile> = {};
  let isValid = true;

  // Username: Min 3 chars
  if (!profile.username || profile.username.trim().length < 3) {
    errors.username = "Username must be at least 3 characters.";
    isValid = false;
  }

  // First Name: Required
  if (!profile.firstName || profile.firstName.trim().length === 0) {
    errors.firstName = "First name is required.";
    isValid = false;
  }

  // Last Name: Required
  if (!profile.lastName || profile.lastName.trim().length === 0) {
    errors.lastName = "Last name is required.";
    isValid = false;
  }

  // Email: Regex check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!profile.email || !emailRegex.test(profile.email)) {
    errors.email = "Please enter a valid email address.";
    isValid = false;
  }

  // DOB: Must be valid and in the past
  if (!profile.dateOfBirth) {
    errors.dateOfBirth = "Date of birth is required.";
    isValid = false;
  } else {
    const date = new Date(profile.dateOfBirth);
    const now = new Date();
    if (isNaN(date.getTime()) || date >= now) {
      errors.dateOfBirth = "Date of birth must be a valid past date.";
      isValid = false;
    }
  }

  return { isValid, errors };
};

// --- Storage Logic ---

export const saveUserProfile = (profile: UserProfile): void => {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
};

export const getUserProfile = (): UserProfile | null => {
  const data = localStorage.getItem(PROFILE_KEY);
  return data ? JSON.parse(data) : null;
};

export const saveLesson = (lesson: SavedLesson): void => {
  const lessons = getSavedLessons();
  lessons.unshift(lesson); // Add to top
  localStorage.setItem(LESSONS_KEY, JSON.stringify(lessons));
};

export const getSavedLessons = (): SavedLesson[] => {
  const data = localStorage.getItem(LESSONS_KEY);
  return data ? JSON.parse(data) : [];
};

export const getTeachingHistorySummary = (): string => {
  const lessons = getSavedLessons();
  if (lessons.length === 0) return "No previous lessons recorded.";

  // Summarize last 5 lessons for the AI context
  const recent = lessons.slice(0, 5);
  return recent.map(l => 
    `- Topic: ${l.request.topic} (Subject: ${l.request.subject})`
  ).join('\n');
};
