/**
 * Content Script - Page Data Extraction
 *
 * This script runs on workatastartup.com pages and scrapes:
 * - Job listings: title, requirements, responsibilities
 * - Company info: name, YC batch, team size, funding, description
 *
 * Scraping Strategy:
 * The site's DOM structure isn't consistent, so we use multiple
 * fallback methods for each piece of data:
 *
 * For company names:
 * 1. Look for h1 tags (filtering out navigation headers)
 * 2. Find text near YC batch badge pattern "Company (S24)"
 * 3. Convert URL slug to title case as last resort
 *
 * For job data:
 * 1. Look for semantic elements (h1, lists after "Requirements")
 * 2. Parse list items following relevant headers
 *
 * Communication:
 * - Listens for GET_PAGE_DATA messages from side panel
 * - Sends PAGE_CONTEXT_UPDATE on page load/navigation
 * - Uses MutationObserver to detect SPA navigation
 */

import type { PageType, PageContext, JobData, CompanyData } from '../types';

// URL patterns to detect which type of page we're on
const URL_PATTERNS = {
  JOB_LISTING: /workatastartup\.com\/jobs\/(\d+)/,
  COMPANY_PAGE: /workatastartup\.com\/companies\/([a-z0-9-]+)/,
  JOBS_LIST: /workatastartup\.com\/jobs\/?$/,
  JOBS_FILTERED: /workatastartup\.com\/jobs\/[rl]\//,
};

function detectPageType(): PageType {
  const url = window.location.href;

  if (URL_PATTERNS.JOB_LISTING.test(url)) return 'job_listing';
  if (URL_PATTERNS.COMPANY_PAGE.test(url)) return 'company_page';
  if (URL_PATTERNS.JOBS_FILTERED.test(url)) return 'jobs_filtered';
  if (URL_PATTERNS.JOBS_LIST.test(url)) return 'jobs_list';

  return 'unknown';
}

function scrapeJobData(): JobData | null {
  try {
    // Try to find job details on the page
    const titleEl = document.querySelector('h1, [data-testid="job-title"]');
    const companyEl = document.querySelector('[data-testid="company-name"], .company-name, h2 a');
    const locationEl = document.querySelector('[data-testid="location"], .location');
    const descriptionEl = document.querySelector('[data-testid="job-description"], .job-description, .description');

    // Extract requirements and responsibilities from list items
    const allLists = document.querySelectorAll('ul');
    const requirements: string[] = [];
    const responsibilities: string[] = [];

    allLists.forEach((list) => {
      const prevEl = list.previousElementSibling;
      const prevText = prevEl?.textContent?.toLowerCase() || '';

      const items = Array.from(list.querySelectorAll('li')).map((li) => li.textContent?.trim() || '');

      if (prevText.includes('requirement') || prevText.includes('qualif') || prevText.includes('need')) {
        requirements.push(...items);
      } else if (prevText.includes('responsib') || prevText.includes('what you')) {
        responsibilities.push(...items);
      }
    });

    // Extract job ID from URL
    const urlMatch = window.location.href.match(/\/jobs\/(\d+)/);
    const jobId = urlMatch ? urlMatch[1] : Date.now().toString();

    // Extract company slug
    const companyLink = document.querySelector('a[href*="/companies/"]');
    const companySlugMatch = companyLink?.getAttribute('href')?.match(/\/companies\/([a-z0-9-]+)/);
    const companySlug = companySlugMatch ? companySlugMatch[1] : '';

    return {
      id: jobId,
      title: titleEl?.textContent?.trim() || 'Unknown Title',
      company: companyEl?.textContent?.trim() || 'Unknown Company',
      companySlug,
      location: locationEl?.textContent?.trim() || 'Remote',
      requirements: requirements.length > 0 ? requirements : ['Requirements not found on page'],
      responsibilities: responsibilities.length > 0 ? responsibilities : ['Responsibilities not found on page'],
      description: descriptionEl?.textContent?.trim() || '',
      applyUrl: window.location.href,
    };
  } catch (error) {
    console.error('Error scraping job data:', error);
    return null;
  }
}

function scrapeCompanyData(): CompanyData | null {
  try {
    // Extract company slug from URL
    const urlMatch = window.location.href.match(/\/companies\/([a-z0-9-]+)/);
    const slug = urlMatch ? urlMatch[1] : '';

    // Try multiple selectors for company name
    let companyName = '';

    // Method 1: Look for h1 that contains company name (not navigation)
    const h1Els = document.querySelectorAll('h1');
    for (const h1 of h1Els) {
      const text = h1.textContent?.trim() || '';
      // Skip if it looks like navigation or generic header
      if (text && !text.includes('Companies') && !text.includes('Jobs') && text.length < 100) {
        companyName = text;
        break;
      }
    }

    // Method 2: Look for company name near YC batch badge (e.g., "Capitol AI (S24)")
    if (!companyName) {
      const pageText = document.body.innerHTML;
      const batchMatch = pageText.match(/([A-Z][A-Za-z0-9\s&.-]+)\s*\([SWF]\d{2}\)/);
      if (batchMatch) {
        companyName = batchMatch[1].trim();
      }
    }

    // Method 3: Convert slug to title case as fallback
    if (!companyName && slug) {
      companyName = slug.split('-').map(word =>
        word.charAt(0).toUpperCase() + word.slice(1)
      ).join(' ');
    }

    // Extract YC batch (e.g., "S24", "W23")
    let ycBatch = '';
    const batchMatch = document.body.textContent?.match(/\(([SWF]\d{2})\)/);
    if (batchMatch) {
      ycBatch = batchMatch[1];
    }

    // Find description - look for "About" section or first substantial paragraph
    let description = '';
    const aboutHeader = Array.from(document.querySelectorAll('h2, h3, h4, div')).find(
      el => el.textContent?.trim().toLowerCase() === 'about'
    );
    if (aboutHeader) {
      // Get text content after "About" header
      let sibling = aboutHeader.nextElementSibling;
      while (sibling && !description) {
        const text = sibling.textContent?.trim() || '';
        if (text.length > 50) {
          description = text;
        }
        sibling = sibling.nextElementSibling;
      }
    }

    // Fallback: find first paragraph with substantial content
    if (!description) {
      const paragraphs = document.querySelectorAll('p, div');
      for (const p of paragraphs) {
        const text = p.textContent?.trim() || '';
        if (text.length > 100 && !text.includes('©') && !text.includes('cookie')) {
          description = text.slice(0, 500);
          break;
        }
      }
    }

    // Find team size (look for "X people" pattern)
    let teamSize = '';
    const teamMatch = document.body.textContent?.match(/(\d+)\s*people/i);
    if (teamMatch) {
      teamSize = teamMatch[1] + ' people';
    }

    // Find tags/categories - look for pill/badge elements
    const tags: string[] = [];
    const pillSelectors = ['[class*="tag"]', '[class*="pill"]', '[class*="badge"]', '[class*="chip"]'];
    for (const selector of pillSelectors) {
      const els = document.querySelectorAll(selector);
      els.forEach(el => {
        const text = el.textContent?.trim() || '';
        if (text && text.length < 50 && !tags.includes(text)) {
          tags.push(text);
        }
      });
    }

    // Try to find funding info
    const pageText = document.body.textContent || '';
    const fundingMatch = pageText.match(/\$[\d.]+[MBK]/i);
    const funding = fundingMatch ? fundingMatch[0] : undefined;

    // Determine stage from YC batch or text
    let stage = 'Early Stage';
    if (pageText.toLowerCase().includes('series c') || pageText.toLowerCase().includes('series d')) {
      stage = 'Series C+';
    } else if (pageText.toLowerCase().includes('series b')) {
      stage = 'Series B';
    } else if (pageText.toLowerCase().includes('series a')) {
      stage = 'Series A';
    } else if (pageText.toLowerCase().includes('seed') || ycBatch) {
      stage = 'Seed';
    }

    return {
      name: companyName || 'Unknown Company',
      slug,
      description,
      stage,
      funding,
      teamSize,
      ycBatch,
      tags: tags.slice(0, 5), // Limit to 5 tags
    };
  } catch (error) {
    console.error('Error scraping company data:', error);
    return null;
  }
}

function getPageContext(): PageContext {
  const type = detectPageType();
  const context: PageContext = {
    type,
    url: window.location.href,
  };

  if (type === 'job_listing') {
    context.jobData = scrapeJobData() || undefined;
    context.companyData = scrapeCompanyData() || undefined;
  } else if (type === 'company_page') {
    context.companyData = scrapeCompanyData() || undefined;
  }

  return context;
}

// Listen for messages from service worker or side panel
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'GET_PAGE_DATA') {
    const context = getPageContext();
    sendResponse({ type: 'PAGE_DATA', payload: context });
    return true;
  }
  return false;
});

// Notify service worker when page loads
function notifyPageLoad() {
  const context = getPageContext();

  chrome.runtime.sendMessage({
    type: 'PAGE_CONTEXT_UPDATE',
    payload: context,
  }).catch(() => {
    // Extension context may not be available
  });
}

// Run on page load
if (document.readyState === 'complete') {
  notifyPageLoad();
} else {
  window.addEventListener('load', notifyPageLoad);
}

// Also notify on URL changes (for SPA navigation)
let lastUrl = window.location.href;
const observer = new MutationObserver(() => {
  if (window.location.href !== lastUrl) {
    lastUrl = window.location.href;
    setTimeout(notifyPageLoad, 500); // Wait for DOM to update
  }
});

observer.observe(document.body, { childList: true, subtree: true });

console.log('YC AI PM Assistant: Content script loaded');
