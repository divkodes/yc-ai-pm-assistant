import { useState, useEffect } from 'react';
import type { PageContext, MatchScore as MatchScoreType } from '../types';
import { storage } from '../services/storage';
import { geminiAPI } from '../services/gemini-api';
import JobDetails from './components/JobDetails';
import CompanyResearch from './components/CompanyResearch';
import MatchScore from './components/MatchScore';
import MessageGenerator from './components/MessageGenerator';

export default function SidePanel() {
  const [pageContext, setPageContext] = useState<PageContext | null>(null);
  const [matchScore, setMatchScore] = useState<MatchScoreType | null>(null);
  const [isLoadingMatch, setIsLoadingMatch] = useState(false);
  const [isConfigured, setIsConfigured] = useState({ hasApiKey: false, hasResume: false });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Check configuration
    checkConfiguration();

    // Get initial page data
    fetchPageData();

    // Listen for page updates
    chrome.runtime.onMessage.addListener((message) => {
      if (message.type === 'PAGE_CONTEXT_UPDATE') {
        setPageContext(message.payload);
        setMatchScore(null); // Reset match score on new page
      }
    });
  }, []);

  async function checkConfiguration() {
    const config = await storage.isConfigured();
    setIsConfigured(config);
  }

  async function fetchPageData() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) return;

      const response = await chrome.tabs.sendMessage(tab.id, { type: 'GET_PAGE_DATA' });
      if (response?.payload) {
        setPageContext(response.payload);
      }
    } catch (err) {
      console.error('Error fetching page data:', err);
    }
  }

  async function handleAnalyzeMatch() {
    if (!pageContext?.jobData || !pageContext?.companyData) {
      setError('Job and company data required');
      return;
    }

    setIsLoadingMatch(true);
    setError(null);

    try {
      const resumeResult = await storage.getResume();
      if (!resumeResult) {
        setError('Please upload your resume in Settings first');
        setIsLoadingMatch(false);
        return;
      }

      const score = await geminiAPI.analyzeJobMatch(
        pageContext.jobData,
        pageContext.companyData,
        resumeResult.structured
      );
      setMatchScore(score);
    } catch (err) {
      console.error('Error analyzing match:', err);
      setError(err instanceof Error ? err.message : 'Failed to analyze match');
    } finally {
      setIsLoadingMatch(false);
    }
  }

  function openSettings() {
    chrome.runtime.openOptionsPage();
  }

  // Not on a supported page
  if (!pageContext || pageContext.type === 'unknown') {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <Header onOpenSettings={openSettings} />
        <div className="mt-8 text-center">
          <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold text-gray-900 mb-2">Navigate to a Job</h2>
          <p className="text-sm text-gray-600 mb-4">
            Visit a job listing on workatastartup.com to get started.
          </p>
          <a
            href="https://www.workatastartup.com/jobs"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
          >
            Browse Jobs
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
          </a>
        </div>
      </div>
    );
  }

  // Not configured
  if (!isConfigured.hasApiKey || !isConfigured.hasResume) {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <Header onOpenSettings={openSettings} />
        <div className="mt-8">
          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg mb-4">
            <h3 className="font-semibold text-yellow-800 mb-2">Setup Required</h3>
            <ul className="text-sm text-yellow-700 space-y-1">
              {!isConfigured.hasApiKey && (
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-yellow-500 rounded-full"></span>
                  Add your Gemini API key
                </li>
              )}
              {!isConfigured.hasResume && (
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 bg-yellow-500 rounded-full"></span>
                  Upload your resume
                </li>
              )}
            </ul>
          </div>
          <button
            onClick={openSettings}
            className="w-full px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
          >
            Open Settings
          </button>
        </div>
      </div>
    );
  }

  // Job listing view
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="sticky top-0 bg-gray-50 z-10 p-4 border-b border-gray-200">
        <Header onOpenSettings={openSettings} />
      </div>

      <div className="p-4 space-y-4">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Job Details */}
        <JobDetails job={pageContext.jobData || null} />

        {/* Company Research */}
        <CompanyResearch company={pageContext.companyData || null} isLoading={false} />

        {/* Match Score */}
        <div>
          {!matchScore && !isLoadingMatch && (
            <button
              onClick={handleAnalyzeMatch}
              disabled={!pageContext.jobData}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 mb-4"
            >
              Analyze Match
            </button>
          )}
          <MatchScore score={matchScore} isLoading={isLoadingMatch} />
        </div>

        {/* Message Generator */}
        <MessageGenerator
          job={pageContext.jobData || null}
          company={pageContext.companyData || null}
          onMessageGenerated={() => {}}
        />
      </div>
    </div>
  );
}

function Header({ onOpenSettings }: { onOpenSettings: () => void }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-orange-600 rounded-lg flex items-center justify-center">
          <span className="text-white font-bold text-sm">YC</span>
        </div>
        <h1 className="font-semibold text-gray-900">AI PM Assistant</h1>
      </div>
      <button
        onClick={onOpenSettings}
        className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
        title="Settings"
      >
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      </button>
    </div>
  );
}
