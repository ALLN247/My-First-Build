/**
 * Browser-Compatible Google Drive Service
 * Uses REST API and localStorage for browser environments
 *
 * Note: Full Google Drive integration requires backend service or OAuth2 setup
 * For now, this provides a fallback to localStorage
 */

// Types for our Drive operations
export interface DriveFile {
  id: string;
  name: string;
  createdTime: string;
  modifiedTime: string;
}

export interface LessonPlanDocument {
  fileName: string;
  date: Date;
  content: string;
  projectedNextSteps?: string;
}

// Check if Google Drive API is available
const isGoogleDriveAvailable = (): boolean => {
  // In a browser environment, we can't use googleapis package
  // This would need to be implemented with Google's REST API and OAuth2
  return false; // Disabled for browser compatibility
};

/**
 * List all files in the specified Google Drive folder
 * Browser-compatible fallback uses localStorage
 */
export const listLessonPlanFiles = async (): Promise<DriveFile[]> => {
  if (!isGoogleDriveAvailable()) {
    // Fallback to localStorage
    return getLocalLessonPlans();
  }

  // Google Drive REST API implementation would go here
  throw new Error('Google Drive API not available in browser. Using localStorage fallback.');
};

/**
 * Extract date from filename
 * Expected format: [YYYY-MM-DD] - Lesson Plan
 */
export const extractDateFromFilename = (filename: string): Date | null => {
  const dateMatch = filename.match(/\[(\d{4}-\d{2}-\d{2})\]/);
  if (dateMatch) {
    return new Date(dateMatch[1]);
  }
  return null;
};

/**
 * Find the most recent lesson plan file by date in filename
 */
export const getMostRecentLessonPlan = async (): Promise<DriveFile | null> => {
  try {
    const files = await listLessonPlanFiles();

    if (files.length === 0) {
      return null;
    }

    // Sort by date extracted from filename
    const filesWithDates = files
      .map(file => ({
        file,
        date: extractDateFromFilename(file.name),
      }))
      .filter(item => item.date !== null)
      .sort((a, b) => b.date!.getTime() - a.date!.getTime());

    return filesWithDates.length > 0 ? filesWithDates[0].file : null;
  } catch (error) {
    console.warn('Could not find most recent lesson plan:', error);
    return null;
  }
};

/**
 * Read the content of a Google Doc or localStorage
 */
export const readGoogleDoc = async (fileId: string): Promise<string> => {
  if (!isGoogleDriveAvailable()) {
    // Fallback to localStorage
    const content = localStorage.getItem(`lesson_plan_${fileId}`);
    return content || '';
  }

  // Google Drive REST API implementation would go here
  throw new Error('Google Drive API not available');
};

/**
 * Extract "Projected Next Steps" or "Lesson Plan" section from document content
 */
export const extractProjectedNextSteps = (content: string): string => {
  // Look for section headers (case-insensitive)
  const patterns = [
    /Projected Next Steps:?\s*([\s\S]*?)(?=\n\n[A-Z]|$)/i,
    /Tomorrow's Plan:?\s*([\s\S]*?)(?=\n\n[A-Z]|$)/i,
    /Next Lesson:?\s*([\s\S]*?)(?=\n\n[A-Z]|$)/i,
    /Lesson Plan:?\s*([\s\S]*?)(?=\n\n[A-Z]|$)/i,
  ];

  for (const pattern of patterns) {
    const match = content.match(pattern);
    if (match && match[1]) {
      return match[1].trim();
    }
  }

  // If no specific section found, return last 500 characters as context
  return content.slice(-500);
};

/**
 * Get the most recent lesson plan with its projected next steps
 */
export const getPreviousLessonContext = async (): Promise<LessonPlanDocument | null> => {
  try {
    const recentFile = await getMostRecentLessonPlan();

    if (!recentFile) {
      return null;
    }

    const content = await readGoogleDoc(recentFile.id);
    const projectedNextSteps = extractProjectedNextSteps(content);

    return {
      fileName: recentFile.name,
      date: extractDateFromFilename(recentFile.name) || new Date(recentFile.createdTime),
      content: content,
      projectedNextSteps: projectedNextSteps,
    };
  } catch (error) {
    console.warn('Could not get previous lesson context:', error);
    return null;
  }
};

/**
 * Create a new Google Doc with structured content
 * Falls back to localStorage in browser
 */
export const createGoogleDoc = async (title: string, content: string): Promise<string> => {
  if (!isGoogleDriveAvailable()) {
    // Fallback to localStorage
    const id = crypto.randomUUID();
    const file: DriveFile = {
      id,
      name: title,
      createdTime: new Date().toISOString(),
      modifiedTime: new Date().toISOString(),
    };

    // Store both metadata and content
    const files = getLocalLessonPlans();
    files.push(file);
    localStorage.setItem('progressive_lesson_plans', JSON.stringify(files));
    localStorage.setItem(`lesson_plan_${id}`, content);

    return id;
  }

  // Google Drive REST API implementation would go here
  throw new Error('Google Drive API not available');
};

/**
 * Export lesson plan to Google Docs format (or localStorage)
 */
export const exportLessonPlanToGoogleDocs = async (
  observation: string,
  pivot: string,
  tomorrowsPlan: string
): Promise<string> => {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const dateStr = tomorrow.toISOString().split('T')[0]; // YYYY-MM-DD
  const title = `[${dateStr}] - Lesson Plan`;

  const content = `
# ${title}

## Observation
${observation}

## The Pivot
${pivot}

## Tomorrow's Plan
${tomorrowsPlan}
`;

  return await createGoogleDoc(title, content);
};

// ========================================
// LOCALSTORAGE FALLBACK FUNCTIONS
// ========================================

/**
 * Get lesson plans from localStorage
 */
const getLocalLessonPlans = (): DriveFile[] => {
  try {
    const data = localStorage.getItem('progressive_lesson_plans');
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};
