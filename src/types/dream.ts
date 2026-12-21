export interface DreamSymbol {
  name: string;
  meaning: string;
}

export interface DreamArchetype {
  name: string;
  explanation: string;
}

export interface DreamAnalysis {
  language?: string;
  title: string;
  archiveTitle?: string;
  archiveSummary?: string;
  transcript: string;
  mood: string;
  symbols: DreamSymbol[];
  archetypes: DreamArchetype[];
  subconscious_message: string;
  reflection_questions: string[];
}

export interface DreamChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

export interface DreamEntry extends DreamAnalysis {
  id: string;
  createdAt: string;
  inputMode: "voice" | "text";
  durationSec?: number;
  idempotencyKey?: string;
  contentFingerprint?: string;
  checkedQuestions: number[];
  messages: DreamChatMessage[];
}

export type AppScreen = "record" | "journal" | "detail";
