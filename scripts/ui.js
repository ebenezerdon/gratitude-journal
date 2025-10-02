/* ui.js
   Main UI module. Defines window.App with init and render functions.
   Uses App.Helpers and App.Storage from helpers.js.
*/
(function(window, $){
  'use strict';

  window.App = window.App || {};

  // Application state
  App.state = {
    entries: [],
    settings: {},
    prompts: [
      'What is one small thing that made you smile today?',
      'Name a person you are grateful for and why.',
      'What challenge taught you something useful recently?',
      'What is something you take for granted but appreciate today?',
      'What did you do today that aligns with your values?',
      'Describe a simple moment today that felt peaceful.'
    ],
    ui: {
      currentMood: null,
      currentPromptIndex: 0,
      showHistory: true
    }
  };

  // Render helpers
  App.render = function(){
    try{
      App.renderHeader();
      App.renderPrompt();
      App.renderEntries();
      App.renderStats();
      App.renderPromptsList();
    } catch(e){ console.error('Render failed', e); }
  };

  App.init = function(){
    // load from storage
    App.state.entries = App.Storage.loadEntries();
    App.state.settings = App.Storage.loadSettings() || { lastPromptIndex: 0 };
    App.state.ui.currentPromptIndex = App.state.settings.lastPromptIndex || 0;

    // bind events
    App.bindUI();

    // initial render
    App.render();
  };

  App.bindUI = function(){
    // save entry
    $('#entry-form').on('submit', function(e){
      e.preventDefault();
      App.handleSaveEntry();
    });

    // mood buttons
    $(document).on('click', '.mood-btn', function(){
      const $b = $(this);
      const mood = $b.data('mood');
      App.state.ui.currentMood = mood;
      $('.mood-btn').attr('aria-pressed','false');
      $b.attr('aria-pressed','true');
    });

    // prompt controls
    $('#btn-new-prompt').on('click', function(){ App.nextPrompt(); });

    // prompts insertion
    $(document).on('click', '.prompt-item', function(){
      const idx = $(this).data('index');
      App.insertPromptIntoEditor(idx);
    });

    // history toggle
    $('#btn-toggle-history').on('click', function(){
      App.state.ui.showHistory = !App.state.ui.showHistory;
      $('#entries-list').toggle(App.state.ui.showHistory);
      $(this).attr('aria-expanded', App.state.ui.showHistory);
    });

    // edit and delete
    $(document).on('click', '.btn-edit', function(){
      const id = $(this).closest('[data-id]').data('id');
      App.populateEditorForEdit(id);
    });
    $(document).on('click', '.btn-delete', function(){
      const id = $(this).closest('[data-id]').data('id');
      App.deleteEntry(id);
    });

    // privacy toggle in list
    $(document).on('click', '.btn-toggle-private', function(){
      const id = $(this).closest('[data-id]').data('id');
      App.togglePrivate(id);
    });

    // reset data
    $('#btn-clear-data').on('click', function(){
      if (!confirm('Reset all local journal data? This cannot be undone.')) return;
      App.Storage.clearAll();
      App.state.entries = [];
      App.state.settings = { lastPromptIndex: 0 };
      App.state.ui.currentPromptIndex = 0;
      App.showToast('Data cleared');
      App.render();
    });

    // save keyboard-friendly: Ctrl+Enter to save
    $('#entry-text').on('keydown', function(e){
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter'){
        e.preventDefault();
        $('#entry-form').submit();
      }
    });
  };

  /* UI Actions */
  App.getTodayIso = function(){ return App.Helpers.isoDate(); };

  App.handleSaveEntry = function(){
    const text = $('#entry-text').val().trim();
    const max = 1000;
    const $err = $('#form-error');
    $err.addClass('sr-only');
    if (!text){
      $err.removeClass('sr-only').text('Please write something before saving.');
      $('#entry-text').focus();
      return;
    }
    if (text.length > max){
      $err.removeClass('sr-only').text('Entry is too long. Keep it under ' + max + ' characters.');
      $('#entry-text').focus();
      return;
    }

    const privacy = !!$('#privacy-toggle').prop('checked');
    const mood = App.state.ui.currentMood || null;
    const prompt = $('#current-prompt').text() || null;

    // If editing, detect hidden edit id on form
    const editingId = $('#entry-form').data('editing') || null;
    if (editingId){
      const idx = App.state.entries.findIndex(e => e.id === editingId);
      if (idx >= 0){
        App.state.entries[idx].text = text;
        App.state.entries[idx].mood = mood;
        App.state.entries[idx].private = privacy;
        App.state.entries[idx].prompt = prompt;
        App.state.entries[idx].updatedAt = new Date().toISOString();
        App.Storage.saveEntries(App.state.entries);
        App.showToast('Entry updated');
        $('#entry-form').removeData('editing');
        App.clearEditor();
        App.render();
        return;
      }
    }

    // create new entry
    const entry = {
      id: App.Helpers.uid(),
      date: App.getTodayIso(),
      text, mood, prompt, private: privacy,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    App.state.entries.unshift(entry);
    App.Storage.saveEntries(App.state.entries);
    App.showToast('Saved successfully');
    App.clearEditor();
    App.render();
  };

  App.clearEditor = function(){
    $('#entry-text').val('');
    $('#privacy-toggle').prop('checked', false);
    App.state.ui.currentMood = null;
    $('.mood-btn').attr('aria-pressed','false');
    $('#entry-form').removeData('editing');
  };

  App.populateEditorForEdit = function(id){
    const item = App.state.entries.find(e => e.id === id);
    if (!item) return;
    $('#entry-text').val(item.text);
    $('#privacy-toggle').prop('checked', !!item.private);
    App.state.ui.currentMood = item.mood || null;
    $('.mood-btn').attr('aria-pressed','false');
    if (item.mood){ $('.mood-btn').filter(function(){ return $(this).data('mood') === item.mood; }).attr('aria-pressed','true'); }
    $('#entry-form').data('editing', id);
    $('#entry-text').focus();
    App.showToast('Editing entry from ' + App.Helpers.formatHuman(item.createdAt));
  };

  App.deleteEntry = function(id){
    if (!confirm('Delete this entry?')) return;
    App.state.entries = App.state.entries.filter(e => e.id !== id);
    App.Storage.saveEntries(App.state.entries);
    App.showToast('Entry deleted');
    App.render();
  };

  App.togglePrivate = function(id){
    const item = App.state.entries.find(e => e.id === id);
    if (!item) return;
    item.private = !item.private;
    item.updatedAt = new Date().toISOString();
    App.Storage.saveEntries(App.state.entries);
    App.render();
  };

  /* Prompts */
  App.nextPrompt = function(){
    const total = App.state.prompts.length;
    App.state.ui.currentPromptIndex = (App.state.ui.currentPromptIndex + 1) % total;
    App.state.settings.lastPromptIndex = App.state.ui.currentPromptIndex;
    App.Storage.saveSettings(App.state.settings);
    App.renderPrompt();
    App.showToast('New prompt');
  };

  App.renderHeader = function(){
    $('#current-date').text(new Date().toLocaleDateString(undefined, { weekday:'long', month:'short', day:'numeric' }));
  };

  App.renderPrompt = function(){
    const prompt = App.state.prompts[App.state.ui.currentPromptIndex] || App.state.prompts[0];
    $('#current-prompt').text(prompt);
  };

  App.insertPromptIntoEditor = function(index){
    const p = App.state.prompts[index];
    if (!p) return;
    const $ta = $('#entry-text');
    const existing = $ta.val().trim();
    $ta.val(existing ? existing + '\n\n' + p : p);
    $ta.focus();
    App.showToast('Prompt inserted');
  };

  App.renderPromptsList = function(){
    const $box = $('#prompts');
    $box.empty();
    App.state.prompts.forEach((p, i) => {
      const el = $(`<button type="button" class="btn-secondary text-left prompt-item" data-index="${i}" aria-label="Insert prompt">${p}</button>`);
      $box.append(el);
    });
  };

  /* Entries rendering and stats */
  App.renderEntries = function(){
    // sort entries by createdAt desc
    App.state.entries.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));

    const $list = $('#entries-list');
    $list.empty();
    if (App.state.entries.length === 0){
      $list.append('<p class="small-muted">No entries yet. Start by writing a short gratitude or reflection.</p>');
    } else {
      App.state.entries.slice(0,50).forEach(entry => {
        const displayText = entry.private ? '<em>Private entry</em>' : entry.text.replace(/\n/g, '<br>');
        const mood = entry.mood ? `<span class="ml-2" aria-hidden="true">${entry.mood}</span>` : '';
        const timeLabel = App.Helpers.formatHuman(entry.createdAt);
        const item = $(
          `
          <article class="p-3 border border-gray-100 rounded-md" data-id="${entry.id}">
            <div class="flex items-start justify-between">
              <div>
                <div class="text-sm text-gray-600">${timeLabel}${mood}</div>
                <div class="mt-2 text-gray-800 leading-relaxed">${displayText}</div>
              </div>
              <div class="flex flex-col items-end ml-4 gap-2">
                <div class="text-xs text-gray-400">${entry.prompt ? 'Prompted' : 'Free'}</div>
                <div class="flex gap-2">
                  <button class="btn-secondary btn-edit" title="Edit entry">Edit</button>
                  <button class="btn-secondary btn-delete" title="Delete entry">Delete</button>
                  <button class="btn-secondary btn-toggle-private" title="Toggle privacy">${entry.private ? 'Unhide' : 'Private'}</button>
                </div>
              </div>
            </div>
          </article>
          `);
        $list.append(item);
      });
    }
  };

  App.renderStats = function(){
    const todayIso = App.getTodayIso();
    const entries = App.state.entries;

    // calculate streak: consecutive days including today if there is an entry for today
    const byDate = {};
    entries.forEach(e => { byDate[e.date] = (byDate[e.date] || 0) + 1; });

    // build sorted unique dates
    const dates = Object.keys(byDate).sort().reverse(); // newest first

    let currentStreak = 0;
    let longest = 0;

    if (dates.length > 0){
      // iterate from newest to oldest
      let expecting = App.Helpers.isoDate();
      for (let i = 0; i < dates.length; i++){
        const d = dates[i];
        if (d === expecting){
          currentStreak += 1;
          expecting = App.Helpers.isoDate(new Date(new Date(expecting).getTime() - 24*60*60*1000));
        } else {
          break;
        }
      }

      // longest streak calculation
      let longestRun = 0;
      let run = 0;
      for (let i = 0; i < dates.length; i++){
        if (i === 0) { run = 1; }
        else {
          const prev = new Date(dates[i-1]);
          const cur = new Date(dates[i]);
          const diff = (prev - cur) / (1000*60*60*24);
          if (diff === 1){ run += 1; }
          else { longestRun = Math.max(longestRun, run); run = 1; }
        }
      }
      longest = Math.max(longestRun, run);
    }

    $('#current-streak').text(currentStreak);
    $('#longest-streak').text(longest || 0);
    $('#streak-badge').text('Streak ' + currentStreak);

    // progress toward next day (if you already have today, progress is 100)
    const progress = currentStreak > 0 ? Math.min(100, (currentStreak % 7) / 7 * 100) : 0;
    $('#streak-progress').css('width', (currentStreak > 0 ? 100 : 0) + '%');

    // recent 14 days
    const recent = [];
    for (let i = 13; i >= 0; i--){
      const d = new Date();
      d.setDate(d.getDate() - i);
      recent.push(App.Helpers.isoDate(d));
    }
    const $days = $('#recent-days');
    $days.empty();
    recent.forEach(d => {
      const filled = !!byDate[d];
      const label = App.Helpers.formatHuman(d);
      const el = $(`<div class="day-bubble ${filled ? 'day-filled' : 'day-empty'}" title="${label}">${filled ? '●' : ''}</div>`);
      $days.append(el);
    });
  };

  App.showToast = function(text, time = 3000){
    const $t = $('#toast');
    $t.stop(true,true).text(text).removeClass('hidden').fadeIn(200);
    if (App.Helpers.prefersReducedMotion()){
      setTimeout(() => { $t.hide(); }, time);
    } else {
      $t.delay(time).fadeOut(400);
    }
  };

})(window, jQuery);
