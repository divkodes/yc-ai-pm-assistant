import * as pdfjsLib from 'pdfjs-dist';
import type { TextItem } from 'pdfjs-dist/types/src/display/api';
import type { ResumeData } from '../types';
import { geminiAPI } from './gemini-api';

// Set up PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString();

// Create a basic structure from raw text (fallback when API fails)
function createBasicStructure(rawText: string): ResumeData {
  // Try to extract name from first line
  const lines = rawText.split('\n').filter(l => l.trim());
  const name = lines[0]?.trim() || 'Unknown';

  // Try to find email
  const emailMatch = rawText.match(/[\w.-]+@[\w.-]+\.\w+/);
  const email = emailMatch ? emailMatch[0] : undefined;

  // Try to find phone
  const phoneMatch = rawText.match(/[\d\s\-\(\)]{10,}/);
  const phone = phoneMatch ? phoneMatch[0].trim() : undefined;

  return {
    name,
    email,
    phone,
    summary: 'Resume uploaded - AI structuring unavailable (check API key)',
    relevantExperience: [],
    relevantSkills: [],
    standoutPoints: [],
    rawText,
  };
}

export async function parseResumePDF(file: File, targetJobTitle: string): Promise<{ text: string; structured: ResumeData; structuredByAI: boolean }> {
  // Read file as ArrayBuffer
  const arrayBuffer = await file.arrayBuffer();

  // Load PDF
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  let fullText = '';

  // Extract text from all pages
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .filter((item): item is TextItem => 'str' in item)
      .map((item) => item.str)
      .join(' ');
    fullText += pageText + '\n';
  }

  // Clean up text
  fullText = fullText
    .replace(/\s+/g, ' ')
    .replace(/\n\s*\n/g, '\n')
    .trim();

  // Try to structure with Gemini, but don't fail if it doesn't work
  let structured: ResumeData;
  let structuredByAI = false;

  try {
    structured = await geminiAPI.structureResume(fullText, targetJobTitle);
    structuredByAI = true;
  } catch (error) {
    console.warn('Failed to structure resume with AI, using basic extraction:', error);
    structured = createBasicStructure(fullText);
  }

  return {
    text: fullText,
    structured,
    structuredByAI,
  };
}

export async function parseResumeText(text: string, targetJobTitle: string = 'Product Manager'): Promise<ResumeData> {
  try {
    return await geminiAPI.structureResume(text, targetJobTitle);
  } catch (error) {
    console.warn('Failed to structure resume with AI:', error);
    return createBasicStructure(text);
  }
}
