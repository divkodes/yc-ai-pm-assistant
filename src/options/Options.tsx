import { useState, useEffect } from 'react';
import { storage } from '../services/storage';
import { parseResumePDF } from '../services/pdf-parser';
import type { ResumeData, UserPreferences } from '../types';

export default function Options() {
  const [apiKey, setApiKey] = useState('');
  const [apiKeyStatus, setApiKeyStatus] = useState<'none' | 'saved' | 'saving' | 'error'>('none');
  const [resumeStatus, setResumeStatus] = useState<'none' | 'uploaded' | 'uploading' | 'error' | 'partial'>('none');
  const [resumeData, setResumeData] = useState<ResumeData | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences>({
    defaultTone: 'professional',
    messageLength: 'medium',
    highlightedSkills: [],
    focusAreas: ['ai_experience'],
    targetJobTitle: 'Product Manager',
  });
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [preferencesSaved, setPreferencesSaved] = useState(false);

  useEffect(() => {
    // Load existing settings
    loadSettings();
  }, []);

  async function loadSettings() {
    try {
      const key = await storage.getApiKey();
      if (key) {
        setApiKey('••••••••••••••••••••');
        setApiKeyStatus('saved');
      }

      const resume = await storage.getResume();
      if (resume) {
        setResumeData(resume.structured);
        setResumeStatus('uploaded');
      }

      const prefs = await storage.getPreferences();
      setPreferences(prefs);
    } catch (err) {
      console.error('Error loading settings:', err);
    }
  }

  async function handleSaveApiKey() {
    if (!apiKey || apiKey.startsWith('••')) return;

    setApiKeyStatus('saving');
    try {
      await storage.setApiKey(apiKey);
      setApiKey('••••••••••••••••••••');
      setApiKeyStatus('saved');
      setError(null);
    } catch (err) {
      setApiKeyStatus('error');
      setError('Failed to save API key');
    }
  }

  async function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    // Show filename immediately
    setSelectedFileName(file.name);

    if (!file.type.includes('pdf')) {
      setError('Please upload a PDF file');
      setSelectedFileName(null);
      return;
    }

    setResumeStatus('uploading');
    setError(null);
    setWarning(null);

    try {
      const { text, structured, structuredByAI } = await parseResumePDF(file, preferences.targetJobTitle || 'Product Manager');
      await storage.setResume(text, structured);
      setResumeData(structured);

      if (structuredByAI) {
        setResumeStatus('uploaded');
      } else {
        setResumeStatus('partial');
        setWarning('Resume uploaded but AI structuring failed. Please check your API key is valid. Basic info extracted from PDF.');
      }
    } catch (err) {
      console.error('Error parsing resume:', err);
      setResumeStatus('error');
      setError(`Failed to parse resume: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  }

  async function handleSavePreferences() {
    try {
      await storage.setPreferences(preferences);
      setError(null);
      setPreferencesSaved(true);
      setTimeout(() => setPreferencesSaved(false), 2000);
    } catch (err) {
      setError('Failed to save preferences');
    }
  }

  async function handleClearData() {
    if (!confirm('Are you sure you want to clear all data?')) return;

    await storage.clearApiKey();
    await storage.clearResume();
    setApiKey('');
    setApiKeyStatus('none');
    setResumeData(null);
    setResumeStatus('none');
    setSelectedFileName(null);
    setWarning(null);
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        <h1 className="text-2xl font-bold text-gray-900 mb-8">
          YC AI PM Assistant - Settings
        </h1>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
            {error}
          </div>
        )}

        {warning && (
          <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-yellow-700">
            {warning}
          </div>
        )}

        {/* API Key Section */}
        <section className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Gemini API Key
          </h2>
          <p className="text-sm text-gray-600 mb-4">
            Your API key is stored securely in session storage and cleared when you close the browser.
            Get your key from <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" className="text-orange-600 hover:underline">Google AI Studio</a>.
          </p>
          <div className="flex gap-3">
            <input
              type="password"
              value={apiKey}
              onChange={(e) => {
                setApiKey(e.target.value);
                setApiKeyStatus('none');
              }}
              placeholder="AIza..."
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
            />
            <button
              onClick={handleSaveApiKey}
              disabled={apiKeyStatus === 'saving' || !apiKey || apiKey.startsWith('••')}
              className="px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {apiKeyStatus === 'saving' ? 'Saving...' : 'Save'}
            </button>
          </div>
          {apiKeyStatus === 'saved' && (
            <p className="mt-2 text-sm text-green-600">API key saved successfully</p>
          )}
        </section>

        {/* Resume Upload Section */}
        <section className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Resume
          </h2>
          <p className="text-sm text-gray-600 mb-4">
            Upload your resume PDF. It will be parsed and used to generate personalized cover letters.
            <br />
            <span className="text-orange-600">Note: Make sure your API key is saved first for best results.</span>
          </p>

          <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-orange-500 transition-colors">
            <input
              type="file"
              accept=".pdf"
              onChange={handleFileUpload}
              className="hidden"
              id="resume-upload"
              disabled={resumeStatus === 'uploading'}
            />
            <label
              htmlFor="resume-upload"
              className="cursor-pointer block"
            >
              {resumeStatus === 'uploading' ? (
                <div className="flex flex-col items-center">
                  <svg className="animate-spin h-8 w-8 text-orange-600 mb-2" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <p className="text-gray-600">Parsing {selectedFileName || 'resume'}...</p>
                </div>
              ) : resumeStatus === 'uploaded' ? (
                <div className="flex flex-col items-center">
                  <svg className="h-8 w-8 text-green-600 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <p className="text-green-600 font-medium">Resume uploaded successfully!</p>
                  <p className="text-sm text-gray-500 mt-1">Click to replace</p>
                </div>
              ) : resumeStatus === 'partial' ? (
                <div className="flex flex-col items-center">
                  <svg className="h-8 w-8 text-yellow-600 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <p className="text-yellow-600 font-medium">Resume uploaded (basic mode)</p>
                  <p className="text-sm text-gray-500 mt-1">Click to re-upload with valid API key</p>
                </div>
              ) : resumeStatus === 'error' ? (
                <div className="flex flex-col items-center">
                  <svg className="h-8 w-8 text-red-600 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  <p className="text-red-600 font-medium">Upload failed</p>
                  <p className="text-sm text-gray-500 mt-1">Click to try again</p>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <svg className="h-8 w-8 text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  <p className="text-gray-600">Drop your resume PDF here or click to browse</p>
                </div>
              )}
            </label>
          </div>

          {/* Selected file name */}
          {selectedFileName && resumeStatus !== 'none' && (
            <p className="mt-2 text-sm text-gray-500 text-center">
              File: {selectedFileName}
            </p>
          )}

          {/* Resume Preview */}
          {resumeData && (
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <h3 className="font-medium text-gray-900 mb-3">Extracted Information</h3>
              <div className="space-y-3 text-sm">
                <p><span className="font-medium">Name:</span> {resumeData.name}</p>
                {resumeData.summary && (
                  <div>
                    <span className="font-medium">Summary:</span>
                    <p className="mt-1 text-gray-600">{resumeData.summary}</p>
                  </div>
                )}
                {resumeData.relevantExperience && resumeData.relevantExperience.length > 0 && (
                  <div>
                    <span className="font-medium">Relevant Experience:</span>
                    <ul className="list-disc list-inside mt-1 text-gray-600">
                      {resumeData.relevantExperience.slice(0, 4).map((exp, i) => (
                        <li key={i}>{exp}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {resumeData.relevantSkills && resumeData.relevantSkills.length > 0 && (
                  <div>
                    <span className="font-medium">Skills:</span>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {resumeData.relevantSkills.slice(0, 10).map((skill, i) => (
                        <span key={i} className="px-2 py-1 bg-orange-100 text-orange-700 rounded text-xs">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {resumeData.standoutPoints && resumeData.standoutPoints.length > 0 && (
                  <div>
                    <span className="font-medium">Standout Points:</span>
                    <ul className="list-disc list-inside mt-1 text-gray-600">
                      {resumeData.standoutPoints.map((point, i) => (
                        <li key={i}>{point}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Preferences Section */}
        <section className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Message Preferences
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Default Tone
              </label>
              <select
                value={preferences.defaultTone}
                onChange={(e) => setPreferences({ ...preferences, defaultTone: e.target.value as UserPreferences['defaultTone'] })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
              >
                <option value="professional">Professional</option>
                <option value="casual">Casual</option>
                <option value="enthusiastic">Enthusiastic</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Message Length
              </label>
              <select
                value={preferences.messageLength}
                onChange={(e) => setPreferences({ ...preferences, messageLength: e.target.value as UserPreferences['messageLength'] })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
              >
                <option value="short">Short (100-150 words)</option>
                <option value="medium">Medium (150-200 words)</option>
                <option value="long">Long (200-250 words)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Target Job Title
              </label>
              <input
                type="text"
                value={preferences.targetJobTitle}
                onChange={(e) => setPreferences({ ...preferences, targetJobTitle: e.target.value })}
                placeholder="e.g., AI Product Manager, Senior PM"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                Your resume will be analyzed for this specific role
              </p>
            </div>

            <button
              onClick={handleSavePreferences}
              className="w-full px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700"
            >
              Save Preferences
            </button>
            {preferencesSaved && (
              <p className="mt-2 text-sm text-green-600 text-center">Preferences saved successfully</p>
            )}
          </div>
        </section>

        {/* Clear Data */}
        <section className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Clear Data
          </h2>
          <p className="text-sm text-gray-600 mb-4">
            Remove all stored data including API key and resume.
          </p>
          <button
            onClick={handleClearData}
            className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Clear All Data
          </button>
        </section>
      </div>
    </div>
  );
}
