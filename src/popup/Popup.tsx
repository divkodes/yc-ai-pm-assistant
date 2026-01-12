import { useState, useEffect } from 'react';
import { storage } from '../services/storage';

export default function Popup() {
  const [status, setStatus] = useState({ hasApiKey: false, hasResume: false });
  const [currentUrl, setCurrentUrl] = useState('');
  const [isWAAS, setIsWAAS] = useState(false);

  useEffect(() => {
    checkStatus();
    checkCurrentPage();
  }, []);

  async function checkStatus() {
    const config = await storage.isConfigured();
    setStatus(config);
  }

  async function checkCurrentPage() {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tab?.url) {
        setCurrentUrl(tab.url);
        setIsWAAS(tab.url.includes('workatastartup.com'));
      }
    } catch (err) {
      console.error('Error getting current tab:', err);
    }
  }

  function openSettings() {
    chrome.runtime.openOptionsPage();
  }

  async function openSidePanel() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      await chrome.sidePanel.open({ tabId: tab.id });
    }
    window.close();
  }

  function openWAAS() {
    chrome.tabs.create({ url: 'https://www.workatastartup.com/jobs' });
    window.close();
  }

  const isReady = status.hasApiKey && status.hasResume;

  return (
    <div className="w-80 p-4 bg-white">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4 pb-4 border-b border-gray-200">
        <div className="w-10 h-10 bg-orange-600 rounded-lg flex items-center justify-center">
          <span className="text-white font-bold">YC</span>
        </div>
        <div>
          <h1 className="font-semibold text-gray-900">AI PM Assistant</h1>
          <p className="text-xs text-gray-500">Apply to YC jobs smarter</p>
        </div>
      </div>

      {/* Status */}
      <div className="mb-4">
        <h2 className="text-xs font-semibold text-gray-500 uppercase mb-2">Status</h2>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${status.hasApiKey ? 'bg-green-500' : 'bg-red-500'}`}></span>
            <span className="text-sm text-gray-700">
              API Key: {status.hasApiKey ? 'Configured' : 'Not set'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${status.hasResume ? 'bg-green-500' : 'bg-red-500'}`}></span>
            <span className="text-sm text-gray-700">
              Resume: {status.hasResume ? 'Uploaded' : 'Not uploaded'}
            </span>
          </div>
        </div>
      </div>

      {/* Current Page */}
      <div className="mb-4">
        <h2 className="text-xs font-semibold text-gray-500 uppercase mb-2">Current Page</h2>
        {isWAAS ? (
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm text-green-700 font-medium">On Work at a Startup</p>
            <p className="text-xs text-green-600 mt-1 truncate">{currentUrl}</p>
          </div>
        ) : (
          <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
            <p className="text-sm text-gray-700">Not on workatastartup.com</p>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="space-y-2">
        {isWAAS && isReady && (
          <button
            onClick={openSidePanel}
            className="w-full px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
            </svg>
            Open Assistant Panel
          </button>
        )}

        {!isWAAS && (
          <button
            onClick={openWAAS}
            className="w-full px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            Browse YC Jobs
          </button>
        )}

        {!isReady && (
          <button
            onClick={openSettings}
            className="w-full px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Complete Setup
          </button>
        )}

        <button
          onClick={openSettings}
          className="w-full px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
        >
          Settings
        </button>
      </div>

      {/* Footer */}
      <div className="mt-4 pt-4 border-t border-gray-200 text-center">
        <p className="text-xs text-gray-400">
          Powered by Claude AI
        </p>
      </div>
    </div>
  );
}
