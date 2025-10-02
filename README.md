# Gratitude Journal

This Gratitude Journal is a calm, responsive web app built with Tailwind CSS, jQuery, and modern JavaScript patterns. It stores your entries locally in the browser so your reflections persist across reloads.

This app was built by [Teda.dev](https://teda.dev), the simplest AI app builder for regular people. The README and app structure show how the project is organized and how to run it locally.

Key features
- Daily gratitude entries with optional mood and privacy toggle
- Reflection prompts you can cycle through or insert into your entry
- Streak tracking and a 14 day recent activity view
- Local persistence via localStorage so your journal remains on reload
- Keyboard shortcuts like Ctrl+Enter to save
- Accessible and responsive UI with attention to contrast and touch targets

Files
- index.html  
- styles/main.css  
- scripts/helpers.js  
- scripts/ui.js  
- scripts/main.js

How to use
1. Open index.html in your browser.  
2. Write a short gratitude or use a prompt.  
3. Save to record the entry.  
4. The right column will show your current and longest streak.

Design and accessibility notes
- Semantic HTML and ARIA roles where appropriate
- Focus states and keyboard shortcuts supported
- Respects prefers-reduced-motion for animations

License
This project is provided as-is for personal use.
