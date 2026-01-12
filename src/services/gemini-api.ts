/**
 * Gemini API Service
 *
 * This service handles all AI-powered features using Google's Gemini API:
 * - Resume parsing and structuring based on target job title
 * - Job match analysis comparing candidate experience to requirements
 * - Cover letter generation with customizable tone and focus
 *
 * The prompts are carefully crafted to:
 * - Extract only relevant information (not generic summaries)
 * - Provide honest assessments (not just positive feedback)
 * - Generate natural text (no placeholders or generic phrases)
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import type { CoverLetterParams, ResumeData, JobData, MatchScore, CompanyData } from '../types';
import { storage } from './storage';

class GeminiAPIService {
  // Lazily initialized - only created when first API call is made
  private client: GoogleGenerativeAI | null = null;
  private model: ReturnType<GoogleGenerativeAI['getGenerativeModel']> | null = null;

  async initialize(): Promise<boolean> {
    const apiKey = await storage.getApiKey();
    if (!apiKey) return false;

    this.client = new GoogleGenerativeAI(apiKey);
    this.model = this.client.getGenerativeModel({ model: 'gemini-2.0-flash' });
    return true;
  }

  async generateCoverLetter(params: CoverLetterParams): Promise<string> {
    if (!this.model) {
      const initialized = await this.initialize();
      if (!initialized) throw new Error('API key not configured');
    }

    const prompt = this.buildCoverLetterPrompt(params);

    const result = await this.model!.generateContent(prompt);
    const response = result.response;
    return response.text();
  }

  async analyzeJobMatch(job: JobData, company: CompanyData, resume: ResumeData): Promise<MatchScore> {
    if (!this.model) {
      const initialized = await this.initialize();
      if (!initialized) throw new Error('API key not configured');
    }

    const prompt = this.buildMatchAnalysisPrompt(job, company, resume);

    const result = await this.model!.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    return this.parseMatchAnalysis(text);
  }

  async structureResume(rawText: string, targetJobTitle: string): Promise<ResumeData> {
    if (!this.model) {
      const initialized = await this.initialize();
      if (!initialized) throw new Error('API key not configured');
    }

    const prompt = `You are a resume analyst. Extract the most relevant information from this resume for someone applying to "${targetJobTitle}" positions.

## Resume:
${rawText}

## Task:
Analyze through the lens of a "${targetJobTitle}" role. Extract ONLY what's relevant and compelling for this specific job type.

Return JSON only (no markdown, no code blocks):
{
  "name": "Full name",
  "email": "Email if found",
  "phone": "Phone if found",
  "summary": "2-3 sentence summary positioning this person for ${targetJobTitle} roles. Highlight their unique angle and key value proposition.",
  "relevantExperience": [
    "Achievement 1 with metrics relevant to ${targetJobTitle}",
    "Achievement 2 showing impact and scale",
    "Achievement 3 demonstrating key skills",
    "Achievement 4 if highly relevant"
  ],
  "relevantSkills": ["skill1", "skill2", "skill3", "skill4", "skill5"],
  "standoutPoints": [
    "What makes this candidate unique for ${targetJobTitle}",
    "Key differentiator or unexpected strength"
  ]
}

Guidelines:
- Be selective - only include what truly matters for ${targetJobTitle}
- Prioritize quantified achievements (%, $, users, revenue, etc.)
- For AI/ML roles: highlight LLM work, model development, AI product experience
- For PM roles: highlight product launches, metrics ownership, cross-functional leadership
- For startup roles: highlight 0-to-1 building, scrappiness, wearing multiple hats
- For growth roles: highlight acquisition, retention, experimentation, data-driven decisions
- Summary should sell the candidate, not just describe them`;

    const result = await this.model!.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch ? jsonMatch[0] : text;
      const parsed = JSON.parse(jsonStr);
      return {
        ...parsed,
        rawText,
      };
    } catch {
      return {
        name: 'Unknown',
        summary: 'Resume parsing failed - please try again',
        relevantExperience: [],
        relevantSkills: [],
        standoutPoints: [],
        rawText,
      };
    }
  }

  private buildCoverLetterPrompt(params: CoverLetterParams): string {
    const { job, company, resume, tone, focusArea } = params;

    const toneGuidance = {
      professional: 'Professional and polished, confident but not arrogant',
      casual: 'Friendly and personable, while still being competent',
      enthusiastic: 'Energetic and passionate, showing genuine excitement',
    };

    const focusGuidance = {
      ai_experience: 'Emphasize AI/ML experience, LLM work, and technical AI skills',
      growth_metrics: 'Emphasize growth metrics, user acquisition, and business impact',
      zero_to_one: 'Emphasize 0-to-1 building experience, startup mindset, and scrappiness',
      balanced: 'Balance all aspects of the candidate profile',
    };

    return `You are helping a candidate craft a compelling application message for a YC startup.

## Candidate Profile
Name: ${resume.name}
${resume.summary}

Relevant Experience:
${resume.relevantExperience.map((e) => `- ${e}`).join('\n')}

Skills: ${resume.relevantSkills.join(', ')}

Standout Points:
${resume.standoutPoints.map((p) => `- ${p}`).join('\n')}

## Target Company
Company: ${company.name}
YC Batch: ${company.ycBatch || 'Unknown'}
Stage: ${company.stage}
${company.funding ? `Funding: ${company.funding}` : ''}
Description: ${company.description}
${company.teamSize ? `Team Size: ${company.teamSize}` : ''}

## Job Details
Title: ${job.title}
Location: ${job.location}

Requirements:
${job.requirements.map((r) => `- ${r}`).join('\n')}

Responsibilities:
${job.responsibilities.map((r) => `- ${r}`).join('\n')}

## Instructions
Generate a concise, compelling cover letter (150-200 words) that:
1. Opens with a specific hook related to the company's product/mission - show you've done research
2. Highlights 2-3 most relevant experiences that directly match job requirements
3. Demonstrates genuine understanding of what the company does
4. Shows passion for the problem space they're solving
5. Ends with a confident but humble call to action

Tone: ${toneGuidance[tone]}
Focus: ${focusGuidance[focusArea]}

IMPORTANT:
- Do NOT include subject lines, greetings like "Dear Hiring Manager", or formal letter formatting
- Do NOT use generic phrases like "I'm excited to apply" or "I believe I would be a great fit"
- This is for a text field, so keep it natural and conversational
- Be specific about WHY this company and role, not generic statements
- Lead with value, not with asking for the job
- NEVER use placeholders like [Company Name], [Product], or [anything in brackets] - use the ACTUAL data provided above
- Use "${company.name}" directly in your text, not "[Company Name]"
- Reference specific details from the company description and job requirements

Write the message now:`;
  }

  private buildMatchAnalysisPrompt(job: JobData, company: CompanyData, resume: ResumeData): string {
    return `Analyze how well this candidate matches this specific job. Give an honest, nuanced assessment.

## Candidate
${resume.name}
${resume.summary}

Experience:
${resume.relevantExperience.map((e) => `- ${e}`).join('\n')}

Skills: ${resume.relevantSkills.join(', ')}

Standout Points: ${resume.standoutPoints.join('; ')}

## Job: ${job.title} at ${company.name}
Company Stage: ${company.stage}
${company.description}

Requirements:
${job.requirements.map((r) => `- ${r}`).join('\n')}

Responsibilities:
${job.responsibilities.map((r) => `- ${r}`).join('\n')}

## Your Analysis
Provide an honest match assessment. Return JSON only (no markdown, no code blocks):

{
  "overall": <0-100 score based on actual fit>,
  "summary": "2-3 sentences on overall fit. Be specific about why this score - reference actual experience vs requirements.",
  "strengths": [
    "Specific strength 1 - how candidate's experience X matches requirement Y",
    "Specific strength 2 - with evidence from their background",
    "Specific strength 3 - if applicable"
  ],
  "gaps": [
    "Gap 1 - what's missing or weaker (be honest, empty array if none)",
    "Gap 2 - if any"
  ],
  "recommendation": "Strong Apply / Apply / Apply with Caveats / Skip - with brief reasoning"
}

Be specific and honest. Generic praise isn't helpful. Point to exact matches and real gaps.`;
  }

  private parseMatchAnalysis(text: string): MatchScore {
    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch ? jsonMatch[0] : text;
      return JSON.parse(jsonStr);
    } catch {
      return {
        overall: 0,
        summary: 'Unable to analyze match - please try again',
        strengths: [],
        gaps: ['Analysis failed'],
        recommendation: 'Unable to provide recommendation',
      };
    }
  }
}

export const geminiAPI = new GeminiAPIService();
