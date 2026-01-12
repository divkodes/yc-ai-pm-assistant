# YC AI PM Assistant

A Chrome extension that helps you apply to PM jobs on Y Combinator's Work at a Startup (workatastartup.com) by auto-researching companies and generating tailored cover letters.

Built in ~3 hours using Claude Code as a pair programmer.

## Features

- **Auto-detect job listings** on workatastartup.com
- **Extract company info** (name, YC batch, team size, description)
- **Parse your resume** and extract relevant experience for target roles
- **Generate personalized cover letters** using Google Gemini AI
- **Match analysis** showing your fit for each role
- **One-click copy** to clipboard

## Tech Stack

- Chrome Extension (Manifest V3)
- React + TypeScript + Vite
- Google Gemini API (gemini-2.0-flash)
- PDF.js for resume parsing
- Tailwind CSS

## Installation

### From Source

1. Clone this repository:
   ```bash
   git clone https://github.com/yourusername/yc-ai-pm-assistant.git
   cd yc-ai-pm-assistant
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Build the extension:
   ```bash
   npm run build
   ```

4. Load in Chrome:
   - Go to `chrome://extensions`
   - Enable "Developer mode" (top right toggle)
   - Click "Load unpacked"
   - Select the `dist` folder

## Setup

1. **Get a Gemini API Key**
   - Visit [Google AI Studio](https://aistudio.google.com/apikey)
   - Create a new API key (it's free)

2. **Configure the Extension**
   - Click the extension icon → Settings (gear icon)
   - Enter your Gemini API key
   - Upload your resume (PDF format)
   - Set your target job title (e.g., "AI Product Manager")
   - Click "Save Preferences"

## Usage

1. Navigate to [workatastartup.com/jobs](https://www.workatastartup.com/jobs)
2. Click on any job listing
3. The side panel opens automatically with:
   - **Job Details** - Title, location, requirements
   - **Company Research** - Name, YC batch, funding, description
4. Click **"Analyze Match"** to see how well you fit the role
5. Select tone and focus, then click **"Generate Message"**
6. Edit the generated cover letter if needed
7. Click **"Copy to Clipboard"** and paste into the application form

## Project Structure

```
src/
├── background/           # Service worker - enables side panel on WAAS pages
│   └── service-worker.ts
├── content/              # Content script - scrapes job/company data from pages
│   └── content-script.ts
├── sidepanel/            # Main UI shown in Chrome side panel
│   ├── SidePanel.tsx
│   └── components/
│       ├── JobDetails.tsx
│       ├── CompanyResearch.tsx
│       ├── MatchScore.tsx
│       └── MessageGenerator.tsx
├── options/              # Settings page for API key and resume
│   └── Options.tsx
├── popup/                # Extension popup (quick status)
│   └── Popup.tsx
├── services/             # Core business logic
│   ├── gemini-api.ts     # AI prompts and Gemini API integration
│   ├── storage.ts        # Chrome storage wrapper
│   └── pdf-parser.ts     # Resume PDF parsing
└── types/                # TypeScript interfaces
    └── index.ts
```

## How It Works

1. **Content Script** (`content-script.ts`) runs on workatastartup.com pages and scrapes:
   - Job title, requirements, responsibilities
   - Company name, YC batch, team size, description

2. **Gemini API** (`gemini-api.ts`) provides three AI functions:
   - `structureResume()` - Extracts relevant info from your resume based on target job
   - `analyzeJobMatch()` - Compares your experience to job requirements
   - `generateCoverLetter()` - Creates personalized application messages

3. **Storage** (`storage.ts`) manages data across three Chrome storage types:
   - Session storage - API key (cleared on browser close)
   - Local storage - Resume data (persistent)
   - Sync storage - Preferences (synced across devices)

## Privacy & Security

- **API Key**: Stored in Chrome session storage, cleared when browser closes
- **Resume**: Stored locally in Chrome, never sent to external servers except Gemini
- **No Tracking**: No analytics, no external requests except to Gemini API
- **Open Source**: Full code available for review

## Development

```bash
# Install dependencies
npm install

# Start dev server with hot reload
npm run dev

# Build for production
npm run build

# Type check
npm run typecheck

# Lint
npm run lint
```

## Troubleshooting

**Extension not detecting pages?**
- Make sure you're on `workatastartup.com` (not a different job board)
- Try refreshing the page
- Check that the extension is enabled in `chrome://extensions`

**"Unknown Company" showing?**
- The page structure may have changed
- Try refreshing the page
- Report an issue with the page URL

**Cover letter has placeholders?**
- Make sure your resume is uploaded
- Check that your API key is valid
- Try regenerating

## Contributing

Pull requests welcome! Please:
1. Fork the repo
2. Create a feature branch
3. Make your changes
4. Submit a PR

## License

MIT

## Acknowledgments

- Built with [Claude Code](https://claude.ai/code) as AI pair programmer
- Uses [Google Gemini API](https://ai.google.dev/) for AI generation
- Inspired by the pain of manually tailoring 50+ job applications
