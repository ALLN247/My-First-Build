# Progressive Memory Feature

## Overview

The **Progressive Memory** feature is the engine behind "The 15-Minute Teacher Reset" - an AI-powered tool that helps teachers plan tomorrow's lesson while they drive home today.

## How It Works

### The Concept

Traditional lesson planning requires teachers to spend hours each week planning from scratch. Progressive Memory changes this by:

1. **Remembering where you left off** - Fetches your most recent lesson plan
2. **Analyzing what actually happened** - Compares your plan with today's class transcript
3. **Identifying gaps and wins** - Uses AI to spot where students struggled or excelled
4. **Creating tomorrow's plan** - Generates a seamless continuation that picks up exactly where you left off

### The AI Coach

Progressive Memory is powered by an **Urban Education Coach** persona with expertise in:

- Culturally responsive teaching for Black and brown students
- Hip-Hop culture, Rochester NY news, and sports (Knicks/Giants/Bills) connections
- Real talk, no-jargon communication style
- High expectations with proper scaffolding

## Using Progressive Memory

### Step 1: Upload Today's Transcript

You have three options:

1. **Type/Paste Text** - Manually enter the transcript
2. **Upload File** - Upload a PDF or text file
3. **Record Audio** - Record your class and let AI transcribe it automatically

### Step 2: AI Analysis

The system will:

- Fetch your previous lesson plan (stored locally or from Google Drive)
- Compare what you planned vs. what actually happened
- Identify moments where students were confused or disengaged
- Generate a culturally-relevant plan for tomorrow

### Step 3: Review Your Plan

You'll receive a structured lesson plan with three sections:

#### Observation
What were the WINS from today? What were the GAPS? Specific moments from the transcript.

#### The Pivot
How we're adjusting based on the gap. The new angle. Cultural connections to re-engage.

#### Tomorrow's Plan
A detailed, scripted lesson including:
- **The Hook** - Specific cultural reference (Hip-Hop, local news, sports)
- **The Connection** - Why this matters to students' lives
- **The Activity** - What students will DO
- **The Assessment** - How we'll know they got it
- **Exit Ticket** - One question to check understanding

## Storage Options

### LocalStorage (Default)

By default, Progressive Memory stores lesson plans in your browser's localStorage. This works immediately with no configuration.

**Pros:**
- No setup required
- Works offline
- Private and secure

**Cons:**
- Only accessible from the same browser
- Can be cleared if you clear browser data

### Google Drive Integration (Future)

For teams or multi-device access, you can configure Google Drive integration. This requires:

1. Google Cloud Project with Drive API enabled
2. OAuth2 credentials configured
3. Folder ID for lesson plan storage

*Note: Google Drive integration is currently in development and requires a backend service for browser compatibility.*

## The System Prompt

The core of Progressive Memory is the **Urban Education Coach** system prompt:

```
You are an expert Urban Education Coach and Curriculum Designer specialized in
culturally responsive teaching for Black and brown students in New York.
You are the strategic partner for 'Mr. ALL'N'.

Guidelines:

1. Identify the Gap: Look for moments where students were confused or engagement dropped.

2. Bridge the Culture: Suggest specific, relevant analogies using Hip-Hop culture,
   Rochester NY news, or sports (Knicks/Giants/Bills).

3. Progressive Logic: If the teacher didn't finish the previous lesson,
   your new plan must prioritize finishing that concept before moving on.

4. Tone: Encouraging, direct, and 'Real Talk'. Avoid academic jargon.
   Speak like a mentor coach.

5. High Expectations: Challenge students to level up. Don't water down content—
   scaffold it properly with cultural bridges.

Core Philosophy: "Teamwork makes the dream work."
```

## Technical Architecture

### Services

- **geminiService.ts** - Handles AI generation using Google Gemini 3
  - `generateProgressiveLessonPlan()` - Main generation function
  - `transcribeAudio()` - Audio transcription
  - `URBAN_EDUCATION_COACH_PROMPT` - System prompt

- **googleDriveService.ts** - Handles storage (localStorage fallback)
  - `getPreviousLessonContext()` - Fetches previous plan
  - `exportLessonPlanToGoogleDocs()` - Saves new plan
  - Browser-compatible with localStorage fallback

- **fileParsingService.ts** - Handles file uploads
  - `parseTranscriptFile()` - Parses PDF/text files
  - `audioFileToBase64()` - Converts audio for API

### Components

- **ProgressiveMemory.tsx** - Main UI component
  - File upload interface
  - Audio recording with timer
  - Lesson plan display with structured sections

### Types

- **ProgressiveLessonPlan** - Output structure
- **ProgressiveMemoryContext** - Input for generation
- **TranscriptUpload** - File upload metadata

## The Value Proposition

### Traditional Way
Teacher spends 1+ hours planning each lesson

### With Progressive Memory
1. Teacher records class (0 extra minutes)
2. Upload to app (1 minute)
3. AI generates tomorrow's plan (2-3 minutes)

**Total time: ~5 minutes vs 60+ minutes**

### The Sell

*"I built a tool that plans your tomorrow while you drive home today."*

Progressive Memory doesn't just save time—it creates **better** lessons by:
- Learning from what actually happened
- Never leaving students behind
- Building on cultural connections that work
- Maintaining continuity and momentum

## Future Enhancements

1. **Google Drive Sync** - Full cloud storage with sharing
2. **Voice Commands** - "AI.G, what should I do about the cell cycle tomorrow?"
3. **Pattern Recognition** - "I notice your students always engage more with sports analogies"
4. **Team Collaboration** - Share progressive plans with your department
5. **Student Progress Tracking** - Connect lesson plans to actual student outcomes

## Philosophy

Progressive Memory embodies the core principle: **"Teamwork makes the dream work."**

The AI isn't replacing the teacher—it's **amplifying** them. It handles the mechanical work of planning so teachers can focus on what matters: the human connection, the cultural relevance, the transformation.

Every student is the hero of their own story. Progressive Memory helps teachers write those stories, one day at a time.

---

*"Real talk: We're not here to check boxes. We're here to create transformations."* - AI.G
