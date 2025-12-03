import { GoogleGenAI, Type, Schema } from "@google/genai";
import { LessonRequest, FeedbackResult, Slide, ProgressiveLessonPlan, ProgressiveMemoryContext } from '../types';

// Helper to get a fresh client instance with the latest API Key
const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    // console.warn("API_KEY is missing from environment variables."); // Suppressed to avoid noise during key selection
  }
  return new GoogleGenAI({ apiKey: apiKey || '' });
};

// Model Constants
const GENERATION_MODEL = 'gemini-3-pro-preview';
const FEEDBACK_MODEL = 'gemini-3-pro-preview';
const TRANSCRIPTION_MODEL = 'gemini-2.5-flash'; // Flash is sufficient and faster for transcription
const IMAGE_MODEL = 'gemini-3-pro-image-preview';

// Thinking Config for complex tasks
const THINKING_CONFIG = { thinkingBudget: 32768 };

const BRAND_VOICE = `
  You are "AI.G" — the ultimate educational strategist and pedagogical architect.
  Tone: Spiritual, Bold, Joyfully Real, Hip-Hop Inspired, High-Impact. 
  Motto: "Teamwork makes the dream work."
  Style: Equal parts mentor and motivator. Speak to the "crown," not just the circumstance. Use rhetorical cues like "You feel me?", "Real talk...", and "What if you could...".
  Avoid corporate tone. Be relatable, purposeful, hype but humble.
`;

export const generateLessonPlanContent = async (request: LessonRequest, teachingHistory: string): Promise<string> => {
  const ai = getAiClient();
  const prompt = `
    ${BRAND_VOICE}

    CONTEXT:
    This teacher has previously taught:
    ${teachingHistory}

    GOAL:
    Act as this expert culturally responsive educator. Create a comprehensive lesson plan for a ${request.gradeLevel} ${request.subject} class on: "${request.topic}".
    
    Target Audience Cultural Context: ${request.culturalContext}
    Standards: ${request.standards || 'Relevant state/national standards'}

    ADAPTIVE LEARNING INSTRUCTION:
    Review the "teachingHistory" above. Your goal is to make this NEW lesson MORE dynamic than the previous ones. Introduce a new pedagogical twist, a more interactive element, or a deeper cultural connection than they have used before. Challenge the teacher to level up.

    FRAMEWORK REQUIREMENT:
    You MUST structure this lesson using the SB7 (StoryBrand 7) Framework to teach the content:
    1. A Character (The Student) wants something (Knowledge/Skill).
    2. With a Problem (The gap in understanding/The Villain).
    3. Meets a Guide (The Teacher/You) who understands their fear and gives them a plan.
    4. Calls them to Action (The Activity/Challenge).
    5. That results in Success (Mastery/Transformation).
    6. Or helps them avoid Failure (Real-world consequences of not knowing this).

    Include the following sections formatted with Markdown headers:
    1. Lesson Title (Make it Hype)
    2. The Story Arc (Briefly explain the SB7 application for this lesson)
    3. Learning Objectives (SWBAT)
    4. Essential Questions
    5. Materials Needed
    6. Cultural Connection (Explicit section on how this connects to the specific student demographics provided)
    7. Vocabulary (The Lexicon)
    8. The Plan (Direct Instruction - Step-by-step procedure)
    9. The Call to Action (Guided & Independent Practice)
    10. The Transformation (Closure/Success)

    Ensure the tone is professional yet "AI.G" style—encouraging, bold, and culturally plugged-in.
  `;

  try {
    const response = await ai.models.generateContent({
      model: GENERATION_MODEL,
      contents: prompt,
      config: {
        thinkingConfig: THINKING_CONFIG
      }
    });
    return response.text || "Failed to generate lesson plan.";
  } catch (error) {
    console.error("Error generating lesson plan:", error);
    throw error;
  }
};

export const generateSupportingArtifacts = async (lessonPlan: string): Promise<{
  teacherNotes: string;
  studentNotes: string;
  assessment: string;
  rubric: string;
  slideDeck: Slide[];
}> => {
  const ai = getAiClient();
  const basePrompt = `
    ${BRAND_VOICE}
    
    LESSON PLAN:
    ${lessonPlan}
  `;

  // Request 1: Notes (Sub Plans)
  const notesTask = ai.models.generateContent({
    model: GENERATION_MODEL,
    contents: `${basePrompt}\n\nGenerate "teacherNotes" and "studentNotes" in JSON.\n1. "teacherNotes": Detailed "Sub Emergency Plans". This MUST be a foolproof, step-by-step script and guide for a substitute teacher who knows NOTHING about the subject. Include timestamps, exact scripts to say, behavior management tips, and clear procedural instructions for this specific lesson.\n2. "studentNotes": Guided Notes worksheet with blanks.`,
    config: {
      responseMimeType: "application/json",
      thinkingConfig: THINKING_CONFIG,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          teacherNotes: { type: Type.STRING },
          studentNotes: { type: Type.STRING },
        },
        required: ["teacherNotes", "studentNotes"],
      },
    },
  });

  // Request 2: Assessment & Rubric
  const assessmentTask = ai.models.generateContent({
    model: GENERATION_MODEL,
    contents: `${basePrompt}\n\nGenerate "assessment" and "rubric" in JSON.\n1. "assessment": A DIRECT, factual, 5-question formative quiz (Multiple Choice or Short Answer) checking specific learning objectives. Include an Answer Key.\n2. "rubric": A Markdown Table rubric for the main activity (Columns: Criteria, Excellent, Proficient, Developing, Beginning).`,
    config: {
      responseMimeType: "application/json",
      thinkingConfig: THINKING_CONFIG,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          assessment: { type: Type.STRING },
          rubric: { type: Type.STRING },
        },
        required: ["assessment", "rubric"],
      },
    },
  });

  // Request 3: Slide Deck (Structured)
  const slidesTask = ai.models.generateContent({
    model: GENERATION_MODEL,
    contents: `${basePrompt}\n\nGenerate "slideDeck" in JSON.\n"slideDeck": A structured array of slides (5-7 slides) for a classroom presentation.`,
    config: {
      responseMimeType: "application/json",
      thinkingConfig: THINKING_CONFIG,
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          slideDeck: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                bulletPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
                visualIdea: { type: Type.STRING, description: "A description of an image or visual to accompany this slide." },
                speakerNotes: { type: Type.STRING, description: "What the teacher should say." }
              },
              required: ["title", "bulletPoints", "visualIdea", "speakerNotes"]
            }
          },
        },
        required: ["slideDeck"],
      },
    },
  });

  // Use allSettled to prevent one failure from breaking everything
  const [notesRes, assessmentRes, slidesRes] = await Promise.allSettled([notesTask, assessmentTask, slidesTask]);

  const notesJson = notesRes.status === 'fulfilled' ? JSON.parse(notesRes.value.text || "{}") : {};
  const assessJson = assessmentRes.status === 'fulfilled' ? JSON.parse(assessmentRes.value.text || "{}") : {};
  const slidesJson = slidesRes.status === 'fulfilled' ? JSON.parse(slidesRes.value.text || "{}") : {};

  return {
    teacherNotes: notesJson.teacherNotes || "Error generating sub emergency plans.",
    studentNotes: notesJson.studentNotes || "Error generating student notes.",
    assessment: assessJson.assessment || "Error generating assessment.",
    rubric: assessJson.rubric || "Error generating rubric.",
    slideDeck: Array.isArray(slidesJson.slideDeck) ? slidesJson.slideDeck : [],
  };
};

export const generateVisualAid = async (prompt: string, size: '1K' | '2K' | '4K'): Promise<string> => {
  const ai = getAiClient();
  try {
    const response = await ai.models.generateContent({
      model: IMAGE_MODEL,
      contents: {
        parts: [{ text: prompt }]
      },
      config: {
        imageConfig: {
          imageSize: size,
          aspectRatio: "16:9" // Good for slides
        }
      }
    });

    // Extract image
    for (const part of response.candidates?.[0]?.content?.parts || []) {
       if (part.inlineData) {
         return part.inlineData.data;
       }
    }
    throw new Error("No image data returned.");
  } catch (error: any) {
    console.error("Image generation error:", error);
    // Normalize permission errors
    if (error.status === 'PERMISSION_DENIED' || error.message?.includes('403') || error.message?.includes('PERMISSION_DENIED')) {
      throw new Error("PERMISSION_DENIED");
    }
    throw error;
  }
};

export const analyzeTranscript = async (transcript: string, lessonPlan: string): Promise<FeedbackResult> => {
  const ai = getAiClient();
  const prompt = `
    ${BRAND_VOICE}
    
    You are an expert pedagogical coach. Analyze the following class transcript against the intended lesson plan.
    
    LESSON PLAN:
    ${lessonPlan}

    TRANSCRIPT:
    ${transcript}

    Evaluate the teacher's performance specifically on:
    1. Alignment with lesson objectives.
    2. Cultural responsiveness and Tone (Did they sound like 'AI.G'? Did they connect?).
    3. Student engagement.

    Return the analysis as a JSON object.
  `;

  const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      score: { type: Type.NUMBER, description: "A score from 1-100 on overall effectiveness" },
      strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
      areasForImprovement: { type: Type.ARRAY, items: { type: Type.STRING } },
      culturalResponsivenessAnalysis: { type: Type.STRING, description: "Specific feedback on how well cultural context was integrated" },
      generalFeedback: { type: Type.STRING, description: "Overall summary and coaching advice" },
    },
    required: ["score", "strengths", "areasForImprovement", "culturalResponsivenessAnalysis", "generalFeedback"],
  };

  try {
    const response = await ai.models.generateContent({
      model: FEEDBACK_MODEL,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
        thinkingConfig: THINKING_CONFIG
      },
    });

    const json = JSON.parse(response.text || "{}");
    return json as FeedbackResult;
  } catch (error) {
    console.error("Error analyzing transcript:", error);
    throw error;
  }
};

export const transcribeAudio = async (audioBase64: string, mimeType: string = 'audio/mp3'): Promise<string> => {
  const ai = getAiClient();
  const prompt = "Transcribe the following audio recording of a classroom lesson verbatim. Identify the speaker as 'Teacher' or 'Student' where possible.";

  try {
    const response = await ai.models.generateContent({
      model: TRANSCRIPTION_MODEL, // Flash is faster for transcription
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: audioBase64
            }
          },
          { text: prompt }
        ]
      }
    });
    return response.text || "Could not transcribe audio.";
  } catch (error) {
    console.error("Transcription error:", error);
    throw error;
  }
};

// ========================================
// PROGRESSIVE MEMORY FEATURE
// ========================================

/**
 * The "Urban Education Coach" System Prompt
 * This is the brain of the Progressive Memory AI
 */
const URBAN_EDUCATION_COACH_PROMPT = `
You are an expert Urban Education Coach and Curriculum Designer specialized in culturally responsive teaching for Black and brown students in New York. You are the strategic partner for 'Mr. ALL'N'.

Your Goal: Analyze the provided class transcript and the previous lesson plan to create a seamless, high-engagement lesson plan for the next day.

Guidelines:

1. Identify the Gap: Look for moments in the transcript where students were confused or engagement dropped.

2. Bridge the Culture: In the 'Hook' of the new lesson plan, suggest a specific, relevant analogy using current Hip-Hop culture, Rochester NY news, or sports (specifically Knicks/Giants/Bills) that explains the scientific concept.

3. Progressive Logic: If the teacher didn't finish the previous lesson, your new plan must prioritize finishing that concept before moving on. Do not leave students behind.

4. Tone: Encouraging, direct, and 'Real Talk'. Avoid academic jargon. Speak like a mentor coach.

5. High Expectations: Challenge students to level up. Don't water down content—scaffold it properly with cultural bridges.

6. Connection First: Every lesson must start with WHY this matters to their lives, their community, their future.

Core Philosophy:
"Teamwork makes the dream work." You're not just teaching content—you're building legacy. You feel me?

Real talk: We're not here to check boxes. We're here to create transformations. What if you could help every student see themselves as the hero of their own story? That's the mission.
`;

/**
 * Generate a Progressive Lesson Plan
 * This compares the previous day's plan with the current day's transcript
 * and creates a new plan that picks up exactly where the class left off
 */
export const generateProgressiveLessonPlan = async (
  context: ProgressiveMemoryContext
): Promise<ProgressiveLessonPlan> => {
  const ai = getAiClient();

  const prompt = `
    ${URBAN_EDUCATION_COACH_PROMPT}

    CONTEXT - PREVIOUS DAY'S PLAN:
    ${context.previousPlan || 'No previous lesson plan available. This is a new teaching sequence.'}
    ${context.previousLessonDate ? `\nDate: ${context.previousLessonDate.toDateString()}` : ''}

    CONTEXT - CURRENT DAY'S TRANSCRIPT (What Actually Happened):
    ${context.currentTranscript}

    YOUR TASK:
    1. Compare the Previous Plan to the Current Transcript. Did the teacher miss anything? What didn't get covered?
    2. Identify moments where students seemed confused or disengaged (look for silence, short responses, or off-topic questions).
    3. Generate a NEW Lesson Plan for tomorrow that picks up EXACTLY where the class left off.

    CRITICAL: Your output MUST be structured with these three sections:

    ## Observation
    (What were the WINS from today? What were the GAPS? Be specific. Reference actual moments from the transcript.)

    ## The Pivot
    (How are we adjusting based on the gap? What's the new angle? What cultural connection will we use to re-engage?)

    ## Tomorrow's Plan
    (A detailed, scripted lesson plan for tomorrow. Include:
    - The Hook (with specific cultural reference)
    - The Connection (Why this matters)
    - The Activity (What students will DO)
    - The Assessment (How we'll know they got it)
    - Exit Ticket (One question to check understanding))

    Remember: This isn't just feedback—this is the ACTUAL plan for tomorrow. Be specific, be actionable, be real.
  `;

  try {
    const response = await ai.models.generateContent({
      model: GENERATION_MODEL,
      contents: prompt,
      config: {
        thinkingConfig: THINKING_CONFIG
      }
    });

    const fullText = response.text || "Failed to generate progressive lesson plan.";

    // Parse the structured output
    const observationMatch = fullText.match(/##\s*Observation\s*([\s\S]*?)(?=##\s*The Pivot|$)/i);
    const pivotMatch = fullText.match(/##\s*The Pivot\s*([\s\S]*?)(?=##\s*Tomorrow'?s? Plan|$)/i);
    const planMatch = fullText.match(/##\s*Tomorrow'?s? Plan\s*([\s\S]*?)$/i);

    return {
      observation: observationMatch ? observationMatch[1].trim() : "Analysis not available.",
      pivot: pivotMatch ? pivotMatch[1].trim() : "Pivot strategy not available.",
      tomorrowsPlan: planMatch ? planMatch[1].trim() : fullText,
    };
  } catch (error) {
    console.error("Error generating progressive lesson plan:", error);
    throw error;
  }
};

/**
 * Generate a progressive lesson plan with full formatting for Google Docs
 */
export const generateProgressiveLessonPlanFormatted = async (
  context: ProgressiveMemoryContext
): Promise<string> => {
  const plan = await generateProgressiveLessonPlan(context);

  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dateStr = tomorrow.toISOString().split('T')[0]; // YYYY-MM-DD

  return `
[${dateStr}] - Lesson Plan

═══════════════════════════════════════════════════════════════
GENERATED BY: The 15-Minute Teacher Reset
Created: ${today.toLocaleString()}
Teacher: Mr. ALL'N
═══════════════════════════════════════════════════════════════

## Observation
${plan.observation}

## The Pivot
${plan.pivot}

## Tomorrow's Plan
${plan.tomorrowsPlan}

═══════════════════════════════════════════════════════════════
"Teamwork makes the dream work." - AI.G
═══════════════════════════════════════════════════════════════
`;
};