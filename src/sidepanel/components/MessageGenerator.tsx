import { useState } from 'react';
import type { JobData, CompanyData, ResumeData, CoverLetterParams } from '../../types';
import { geminiAPI } from '../../services/gemini-api';
import { storage } from '../../services/storage';

interface MessageGeneratorProps {
  job: JobData | null;
  company: CompanyData | null;
  onMessageGenerated: (message: string) => void;
}

export default function MessageGenerator({ job, company, onMessageGenerated }: MessageGeneratorProps) {
  const [tone, setTone] = useState<CoverLetterParams['tone']>('professional');
  const [focusArea, setFocusArea] = useState<CoverLetterParams['focusArea']>('balanced');
  const [message, setMessage] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleGenerate() {
    if (!job || !company) {
      setError('Job and company data required');
      return;
    }

    setIsGenerating(true);
    setError(null);

    try {
      const resumeResult = await storage.getResume();
      if (!resumeResult) {
        setError('Please upload your resume in Settings first');
        setIsGenerating(false);
        return;
      }

      const params: CoverLetterParams = {
        job,
        company,
        resume: resumeResult.structured,
        tone,
        focusArea,
      };

      const generatedMessage = await geminiAPI.generateCoverLetter(params);
      setMessage(generatedMessage);
      onMessageGenerated(generatedMessage);

      // Save to history
      await storage.saveGeneratedMessage({
        id: Date.now().toString(),
        jobId: job.id,
        company: company.name,
        message: generatedMessage,
        generatedAt: Date.now(),
      });
    } catch (err) {
      console.error('Error generating message:', err);
      setError(err instanceof Error ? err.message : 'Failed to generate message');
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleCopy() {
    if (!message) return;

    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  }

  const canGenerate = job && company && !isGenerating;

  return (
    <div className="p-4 bg-white rounded-lg border border-gray-200">
      <h3 className="font-semibold text-gray-900 mb-3">Generate Application Message</h3>

      {/* Controls */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Tone</label>
          <select
            value={tone}
            onChange={(e) => setTone(e.target.value as CoverLetterParams['tone'])}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
          >
            <option value="professional">Professional</option>
            <option value="casual">Casual</option>
            <option value="enthusiastic">Enthusiastic</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Focus</label>
          <select
            value={focusArea}
            onChange={(e) => setFocusArea(e.target.value as CoverLetterParams['focusArea'])}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
          >
            <option value="balanced">Balanced</option>
            <option value="ai_experience">AI Experience</option>
            <option value="growth_metrics">Growth Metrics</option>
            <option value="zero_to_one">0-to-1 Building</option>
          </select>
        </div>
      </div>

      {/* Generate Button */}
      <button
        onClick={handleGenerate}
        disabled={!canGenerate}
        className="w-full px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 mb-4"
      >
        {isGenerating ? (
          <>
            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            Generating...
          </>
        ) : (
          <>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            Generate Message
          </>
        )}
      </button>

      {/* Error */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Generated Message */}
      {message && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-medium text-gray-500">Generated Message</label>
            <span className="text-xs text-gray-400">{message.split(' ').length} words</span>
          </div>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full h-48 px-3 py-2 border border-gray-300 rounded-lg text-sm resize-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
          />

          {/* Action Buttons */}
          <div className="flex gap-2 mt-3">
            <button
              onClick={handleCopy}
              className="flex-1 px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 flex items-center justify-center gap-2"
            >
              {copied ? (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  Copied!
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                  </svg>
                  Copy to Clipboard
                </>
              )}
            </button>
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Regenerate
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
