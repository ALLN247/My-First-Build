<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Teach Transformations - Digital Teaching Assistant

An AI-powered teaching assistant designed for culturally responsive education, featuring the revolutionary **Progressive Memory** system.

View your app in AI Studio: https://ai.studio/apps/drive/1FNZNMUsDwXh1J-yX29sbq-vnvSiGSytv

## 🎯 Features

### Progressive Memory: The 15-Minute Teacher Reset

Upload today's class transcript and get tomorrow's lesson plan instantly. The AI:
- Remembers where you left off
- Compares what you planned vs. what actually happened
- Identifies gaps and wins from your class
- Generates a culturally-relevant plan that continues seamlessly

**See [PROGRESSIVE_MEMORY.md](./PROGRESSIVE_MEMORY.md) for full details.**

### Standard Lesson Planning

- **SB7 Framework** - Story-driven lesson structure
- **Cultural Responsiveness** - Hip-Hop, local news, sports connections
- **Complete Toolkit** - Lesson plans, sub plans, slides, assessments, rubrics
- **Learning Arc** - AI learns from your teaching history

### Upload Methods

- **Text** - Type or paste transcripts
- **File** - Upload PDF or text files
- **Audio** - Record class and auto-transcribe

## 🚀 Run Locally

**Prerequisites:** Node.js 16+

1. Install dependencies:
   ```bash
   npm install
   ```

2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key

3. Run the app:
   ```bash
   npm run dev
   ```

4. Open http://localhost:5173 in your browser

## 📝 Quick Start

1. **Set up your profile** - Add your teaching context
2. **Create lessons** - Traditional lesson planning mode
3. **Try Progressive Memory** - Upload a transcript and experience the 15-minute reset

## 🎓 The Philosophy

> "Teamwork makes the dream work." - AI.G

Progressive Memory embodies culturally responsive teaching by:
- Using "Real Talk" language, not academic jargon
- Connecting concepts to Hip-Hop culture, Rochester NY news, Knicks/Giants/Bills
- Maintaining high expectations with proper scaffolding
- Never leaving students behind

## 📚 Documentation

- [Progressive Memory Guide](./PROGRESSIVE_MEMORY.md) - Full feature documentation
- [API Documentation](./types.ts) - TypeScript interfaces and types

## 🔧 Tech Stack

- **Frontend:** React 19, TypeScript, Vite
- **AI:** Google Gemini 3 Pro with thinking budget
- **Storage:** LocalStorage (with Google Drive support planned)
- **Audio:** Web Audio API for recording and transcription

## 🎨 Built For

Urban educators teaching Black and brown students in New York, with specific focus on:
- Rochester NY community connections
- Hip-Hop culture as pedagogical bridge
- Knicks/Giants/Bills sports references
- High-engagement, culturally-anchored teaching
