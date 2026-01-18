class SuggestionManager {
  constructor() {
    this.suggestions = [];
    this.onSuggestionsChange = null;
  }

  updateSuggestions(suggestions) {
    if (!Array.isArray(suggestions)) {
      console.error('Invalid suggestions format: expected array');
      return;
    }
    
    this.suggestions = suggestions;
    console.log(`Updated suggestions: ${this.suggestions.length} items`);
    
    if (this.onSuggestionsChange) {
      this.onSuggestionsChange(this.suggestions);
    }
  }

  clearSuggestions() {
    this.suggestions = [];
    console.log('Cleared suggestions');
    
    if (this.onSuggestionsChange) {
      this.onSuggestionsChange(this.suggestions);
    }
  }

  getSuggestions() {
    return this.suggestions;
  }

  setSuggestionsChangeCallback(callback) {
    this.onSuggestionsChange = callback;
  }
}

module.exports = SuggestionManager;
