import JSZip from "jszip";
import type { DreamEntry } from "@/types/dream";
import { detectDreamLanguage, type DreamLang } from "./format";

interface ExportLabels {
  date: string;
  mood: string;
  archiveTitle: string;
  archiveSummary: string;
  transcriptVoice: string;
  transcriptText: string;
  subconsciousMessage: string;
  symbols: string;
  archetypes: string;
  reflectionQuestions: string;
  dialogue: string;
  userLabel: string;
  assistantLabel: string;
  locale: string;
}

const LABELS: Record<DreamLang, ExportLabels> = {
  uk: {
    date: "Дата",
    mood: "Настрій",
    archiveTitle: "Сюжет",
    archiveSummary: "Короткий переказ",
    transcriptVoice: "Розшифровка сну",
    transcriptText: "Твій сон",
    subconsciousMessage: "Послання підсвідомого",
    symbols: "Ключові символи",
    archetypes: "Архетипи",
    reflectionQuestions: "Питання для рефлексії",
    dialogue: "Діалог рефлексії",
    userLabel: "Ти",
    assistantLabel: "Dream Shadow",
    locale: "uk-UA",
  },
  ru: {
    date: "Дата",
    mood: "Настроение",
    archiveTitle: "Сюжет",
    archiveSummary: "Краткий пересказ",
    transcriptVoice: "Расшифровка сна",
    transcriptText: "Твой сон",
    subconsciousMessage: "Послание подсознания",
    symbols: "Ключевые символы",
    archetypes: "Архетипы",
    reflectionQuestions: "Вопросы для рефлексии",
    dialogue: "Диалог рефлексии",
    userLabel: "Ты",
    assistantLabel: "Dream Shadow",
    locale: "ru-RU",
  },
  pl: {
    date: "Data",
    mood: "Nastrój",
    archiveTitle: "Fabuła",
    archiveSummary: "Krótkie streszczenie",
    transcriptVoice: "Transkrypcja snu",
    transcriptText: "Twój sen",
    subconsciousMessage: "Przesłanie podświadomości",
    symbols: "Kluczowe symbole",
    archetypes: "Archetypy",
    reflectionQuestions: "Pytania do refleksji",
    dialogue: "Dialog refleksji",
    userLabel: "Ty",
    assistantLabel: "Dream Shadow",
    locale: "pl-PL",
  },
  en: {
    date: "Date",
    mood: "Mood",
    archiveTitle: "Plot",
    archiveSummary: "Short Summary",
    transcriptVoice: "Dream Transcript",
    transcriptText: "Your Dream",
    subconsciousMessage: "Subconscious Message",
    symbols: "Key Symbols",
    archetypes: "Archetypes",
    reflectionQuestions: "Reflection Questions",
    dialogue: "Reflection Dialogue",
    userLabel: "You",
    assistantLabel: "Dream Shadow",
    locale: "en-US",
  },
};

export function resolveDreamLanguage(
  dream: DreamEntry,
  fallback: DreamLang = "uk"
): DreamLang {
  const explicit = (dream.language || "").trim().toLowerCase().slice(0, 2);
  if (
    explicit === "uk" ||
    explicit === "ru" ||
    explicit === "pl" ||
    explicit === "en"
  ) {
    return explicit;
  }
  return detectDreamLanguage(
    `${dream.title} ${dream.archiveTitle || ""} ${dream.archiveSummary || ""} ${dream.transcript} ${dream.subconscious_message}`,
    fallback
  );
}

function getDateStamp(isoDate?: string): string {
  const date = isoDate ? new Date(isoDate) : new Date();
  const safe = Number.isNaN(date.getTime()) ? new Date() : date;
  const year = safe.getFullYear();
  const month = String(safe.getMonth() + 1).padStart(2, "0");
  const day = String(safe.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function sanitizeFilenameTitle(title: string): string {
  const cleaned = title
    .replace(/[\/\\:*?"<>|\u0000-\u001F]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[.-]+|[.-]+$/g, "")
    .slice(0, 80);

  return cleaned || "dream";
}

export function buildDreamMarkdownFilename(
  dream: DreamEntry,
  usedNames?: Set<string>
): string {
  const datePart = getDateStamp(dream.createdAt);
  const titlePart = sanitizeFilenameTitle(dream.title);
  const baseName = `${datePart}_${titlePart}`;

  if (!usedNames) {
    return `${baseName}.md`;
  }

  let candidate = `${baseName}.md`;
  let counter = 2;
  while (usedNames.has(candidate.toLowerCase())) {
    candidate = `${baseName}-${counter}.md`;
    counter += 1;
  }
  usedNames.add(candidate.toLowerCase());
  return candidate;
}

export function formatDreamAsMarkdown(dream: DreamEntry): string {
  const lang = resolveDreamLanguage(dream);
  const t = LABELS[lang] ?? LABELS.uk;

  const dateObj = new Date(dream.createdAt);
  const formattedDate = Number.isNaN(dateObj.getTime())
    ? dream.createdAt
    : new Intl.DateTimeFormat(t.locale, {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(dateObj);

  const lines: string[] = [];
  lines.push(`# ${dream.title}`);
  lines.push("");
  lines.push(`- **${t.date}:** ${formattedDate}`);
  if (dream.mood) {
    lines.push(`- **${t.mood}:** ${dream.mood}`);
  }
  const archiveTitle = dream.archiveTitle?.trim();
  const archiveSummary = dream.archiveSummary?.trim();
  if (archiveTitle) {
    lines.push(`- **${t.archiveTitle}:** ${archiveTitle}`);
  }
  if (archiveSummary) {
    lines.push(`- **${t.archiveSummary}:** ${archiveSummary}`);
  }

  if (dream.transcript) {
    lines.push("");
    lines.push(
      `## ${dream.inputMode === "text" ? t.transcriptText : t.transcriptVoice}`
    );
    lines.push("");
    lines.push(dream.transcript);
  }

  if (dream.subconscious_message) {
    lines.push("");
    lines.push(`## ${t.subconsciousMessage}`);
    lines.push("");
    lines.push(dream.subconscious_message);
  }

  if (dream.symbols.length > 0) {
    lines.push("");
    lines.push(`## ${t.symbols}`);
    lines.push("");
    for (const symbol of dream.symbols) {
      lines.push(`- **${symbol.name}** — ${symbol.meaning}`);
    }
  }

  if (dream.archetypes.length > 0) {
    lines.push("");
    lines.push(`## ${t.archetypes}`);
    lines.push("");
    for (const archetype of dream.archetypes) {
      lines.push(`- **${archetype.name}** — ${archetype.explanation}`);
    }
  }

  if (dream.reflection_questions.length > 0) {
    lines.push("");
    lines.push(`## ${t.reflectionQuestions}`);
    lines.push("");
    dream.reflection_questions.forEach((question, idx) => {
      const checked = dream.checkedQuestions.includes(idx) ? "x" : " ";
      lines.push(`- [${checked}] ${question}`);
    });
  }

  if (dream.messages.length > 0) {
    lines.push("");
    lines.push(`## ${t.dialogue}`);
    lines.push("");
    for (const msg of dream.messages) {
      const author = msg.role === "user" ? t.userLabel : t.assistantLabel;
      lines.push(`**${author}:** ${msg.content}`);
      lines.push("");
    }
  }

  return `${lines.join("\n").trim()}\n`;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();

  // Delay revoking URL slightly so iOS Safari finishes initiating the download
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}

export async function exportArchiveAsZip(dreams: DreamEntry[]): Promise<void> {
  if (dreams.length === 0) return;

  const zip = new JSZip();
  const usedNames = new Set<string>();

  for (const dream of dreams) {
    const filename = buildDreamMarkdownFilename(dream, usedNames);
    const markdown = formatDreamAsMarkdown(dream);
    zip.file(filename, markdown);
  }

  const backupPayload = {
    app: "Dream Shadow",
    version: 1,
    exportedAt: new Date().toISOString(),
    totalDreams: dreams.length,
    dreams,
  };
  zip.file("backup.json", JSON.stringify(backupPayload, null, 2));

  const zipBlob = await zip.generateAsync({
    type: "blob",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  const dateStamp = getDateStamp();
  triggerBlobDownload(zipBlob, `dream-shadow-archive-${dateStamp}.zip`);
}

export function downloadSingleDreamMarkdown(dream: DreamEntry): void {
  const filename = buildDreamMarkdownFilename(dream);
  const markdown = formatDreamAsMarkdown(dream);
  const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
  triggerBlobDownload(blob, filename);
}

export async function copyDreamMarkdown(dream: DreamEntry): Promise<boolean> {
  const markdown = formatDreamAsMarkdown(dream);

  if (
    typeof navigator !== "undefined" &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === "function"
  ) {
    try {
      await navigator.clipboard.writeText(markdown);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = markdown;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}
