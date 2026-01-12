// Page types for workatastartup.com
export type PageType = 'job_listing' | 'company_page' | 'jobs_list' | 'jobs_filtered' | 'unknown';

// Job data extracted from page
export interface JobData {
  id: string;
  title: string;
  company: string;
  companySlug: string;
  location: string;
  salary?: string;
  requirements: string[];
  responsibilities: string[];
  description: string;
  postedDate?: string;
  applyUrl?: string;
}

// Company data
export interface CompanyData {
  name: string;
  slug: string;
  description: string;
  stage: string;
  funding?: string;
  teamSize?: string;
  founded?: string;
  location?: string;
  ycBatch?: string;
  website?: string;
  tags: string[];
}

// Parsed resume data - dynamically extracted based on target job title
export interface ResumeData {
  name: string;
  email?: string;
  phone?: string;
  summary: string;                    // AI-generated summary for target job
  relevantExperience: string[];       // Experiences relevant to target job
  relevantSkills: string[];           // Skills that matter for target job
  standoutPoints: string[];           // Unique differentiators
  rawText: string;
}

// Match score - free-form analysis
export interface MatchScore {
  overall: number;
  summary: string;
  strengths: string[];
  gaps: string[];
  recommendation: string;
}

// Page context sent from content script
export interface PageContext {
  type: PageType;
  url: string;
  jobData?: JobData;
  companyData?: CompanyData;
}

// Message types for communication between components
export type MessageType =
  | 'PAGE_CONTEXT_UPDATE'
  | 'GET_PAGE_DATA'
  | 'PAGE_DATA'
  | 'GENERATE_MESSAGE'
  | 'MESSAGE_GENERATED'
  | 'CALCULATE_MATCH'
  | 'MATCH_SCORE'
  | 'GET_RESUME'
  | 'RESUME_DATA'
  | 'PARSE_RESUME'
  | 'RESUME_PARSED'
  | 'GET_SETTINGS'
  | 'SETTINGS_DATA'
  | 'OPEN_SIDE_PANEL';

export interface Message<T = unknown> {
  type: MessageType;
  payload?: T;
  requestId?: string;
}

// Storage schema
export interface StorageSchema {
  apiKey?: string;
  resumeText?: string;
  resumeStructured?: ResumeData;
  preferences?: UserPreferences;
  companyCache?: Record<string, CachedCompany>;
  generatedMessages?: GeneratedMessage[];
}

export interface UserPreferences {
  defaultTone: 'professional' | 'casual' | 'enthusiastic';
  messageLength: 'short' | 'medium' | 'long';
  highlightedSkills: string[];
  focusAreas: string[];
  targetJobTitle: string;
}

export interface CachedCompany {
  data: CompanyData;
  scrapedAt: number;
  expiresAt: number;
}

export interface GeneratedMessage {
  id: string;
  jobId: string;
  company: string;
  message: string;
  generatedAt: number;
}

// Cover letter generation params
export interface CoverLetterParams {
  job: JobData;
  company: CompanyData;
  resume: ResumeData;
  tone: 'professional' | 'casual' | 'enthusiastic';
  focusArea: 'ai_experience' | 'growth_metrics' | 'zero_to_one' | 'balanced';
}
