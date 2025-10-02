/* helpers.js
   Utility functions and localStorage helpers.
   Exposes window.App.Helpers and window.App.Storage.
*/
(function(window, $){
  'use strict';

  const LS_ENTRIES_KEY = 'grat-journal-entries-v1';
  const LS_SETTINGS_KEY = 'grat-journal-settings-v1';

  // Helpers
  const Helpers = {
    uid() {
      // simple unique id
      return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,9);
    },
    isoDate(date = new Date()){
      // return ISO date (yyyy-mm-dd) for daily grouping
      const d = new Date(date);
      const year = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2,'0');
      const day = String(d.getDate()).padStart(2,'0');
      return `${year}-${m}-${day}`;
    },
    formatHuman(dateStr){
      try{
        const d = new Date(dateStr);
        return d.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
      } catch(e){
        return dateStr;
      }
    },
    isSameDay(a,b){
      return Helpers.isoDate(a) === Helpers.isoDate(b);
    },
    daysBetween(a,b){
      const A = new Date(Helpers.isoDate(a));
      const B = new Date(Helpers.isoDate(b));
      const ms = A.getTime() - B.getTime();
      return Math.round(ms / (1000*60*60*24));
    },
    prefersReducedMotion(){
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    },
    safeParse(json, fallback){
      try{ return JSON.parse(json); }catch(e){ return fallback; }
    }
  };

  // Storage API
  const Storage = {
    loadEntries(){
      try{
        const raw = localStorage.getItem(LS_ENTRIES_KEY);
        const list = Helpers.safeParse(raw, []);
        // ensure array and stable shape
        if (!Array.isArray(list)) return [];
        return list.map(item => ({
          id: item.id || Helpers.uid(),
          date: item.date || Helpers.isoDate(),
          text: String(item.text || ''),
          mood: item.mood || null,
          prompt: item.prompt || null,
          private: !!item.private,
          createdAt: item.createdAt || new Date().toISOString(),
          updatedAt: item.updatedAt || item.createdAt || new Date().toISOString()
        }));
      } catch(e) {
        console.error('Failed to load entries', e);
        return [];
      }
    },
    saveEntries(entries){
      try{
        const safe = Array.isArray(entries) ? entries : [];
        localStorage.setItem(LS_ENTRIES_KEY, JSON.stringify(safe));
      } catch(e){ console.error('Failed to save entries', e); }
    },
    loadSettings(){
      try{
        const raw = localStorage.getItem(LS_SETTINGS_KEY);
        return Helpers.safeParse(raw, { lastPromptIndex: 0 });
      } catch(e){ return { lastPromptIndex: 0 }; }
    },
    saveSettings(settings){
      try{ localStorage.setItem(LS_SETTINGS_KEY, JSON.stringify(settings || {})); }catch(e){ console.error('Failed to save settings', e); }
    },
    clearAll(){
      try{ localStorage.removeItem(LS_ENTRIES_KEY); localStorage.removeItem(LS_SETTINGS_KEY); }catch(e){ console.error('Failed clearing storage', e); }
    }
  };

  // Expose
  window.App = window.App || {};
  window.App.Helpers = Helpers;
  window.App.Storage = Storage;

})(window, jQuery);
