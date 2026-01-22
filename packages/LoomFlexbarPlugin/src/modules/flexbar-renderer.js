const { plugin, logger } = require("@eniac/flexdesigner");

/**
 * FlexbarRenderer - Handles UI rendering and interactions for the Flexbar device
 * 
 * Responsible for:
 * - Rendering single suggestion using default key type
 * - Displaying connection status
 * - Handling suggestion click feedback
 */
class FlexbarRenderer {
  constructor(options = {}) {
    // Configuration
    this.maxSuggestions = options.maxSuggestions || 1;
    this.maxTextLength = options.maxTextLength || 50;
    this.maxContextLength = options.maxContextLength || 10;
    this.clickFeedbackDuration = options.clickFeedbackDuration || 500;
    this.defaultTitle = options.defaultTitle || 'Loom';
    this.defaultContextTitle = options.defaultContextTitle || '...';
    
    // Colors
    this.colors = {
      connected: options.connectedColor || '#4CAF50',      // Green
      disconnected: options.disconnectedColor || '#F44336', // Red
      sending: options.sendingColor || '#2196F3',           // Blue
      suggestion: options.suggestionColor || '#424242',     // Gray
      suggestionText: options.suggestionTextColor || '#FFFFFF', // White
      context: options.contextColor || '#616161',           // Darker gray for context
      contextText: options.contextTextColor || '#FFFFFF'    // White
    };

    // Internal state
    this.isClicking = false;  // Track if click feedback is in progress
    
    // Debounce state
    this.renderDebounceTimer = null;
    this.lastSuggestion = null;  // Track the currently displayed suggestion
    this.lastContextText = null; // Track the currently displayed context text
  }

  /**
   * Truncate text to fit in the Flexbar display
   * @param {string} text - Text to truncate
   * @param {number} maxLength - Maximum length (default: this.maxTextLength)
   * @returns {string} Truncated text
   */
  _truncateText(text, maxLength = this.maxTextLength) {
    if (!text || typeof text !== 'string') return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
  }

  /**
   * Format suggestion text for display
   * Handles special characters and whitespace
   * @param {string} text - Text to format
   * @returns {string} Formatted text
   */
  _formatSuggestionText(text) {
    if (!text || typeof text !== 'string') return '';
    // Replace multiple whitespace with single space
    let formatted = text.replace(/\s+/g, ' ').trim();
    // Truncate
    return this._truncateText(formatted);
  }

  /**
   * Extract text from a suggestion object
   * Suggestion format: { id: string, type: string, data: string }
   * @param {Object} suggestion - Suggestion object
   * @returns {string} The suggestion text
   */
  _getSuggestionText(suggestion) {
    if (!suggestion) return '';
    // Suggestion data structure: { id, type, data }
    // For 'text-suggestion' type, data is the text string
    return suggestion.data || suggestion.text || '';
  }

  /**
   * Check if the first suggestion has changed
   * @param {Array} newSuggestions - New suggestions array
   * @returns {boolean} True if changed
   */
  _suggestionChanged(newSuggestions) {
    const newFirst = newSuggestions[0];
    const newText = this._getSuggestionText(newFirst);
    const oldText = this.lastSuggestion?.text || '';
    
    logger.info(`FlexbarRenderer: Comparing suggestions - new: "${newText}", old: "${oldText}"`);
    
    // If we have no previous suggestion and new suggestions exist, it's a change
    if (this.lastSuggestion === null && newFirst) {
      return true;
    }
    
    // If we had a suggestion but now don't, it's a change
    if (this.lastSuggestion !== null && !newFirst) {
      return true;
    }
    
    // Compare text values
    return newText !== oldText;
  }

  /**
   * Render the first suggestion to the Flexbar using plugin.draw()
   * @param {string} serialNumber - Device serial number
   * @param {Object} suggestionKey - The suggestion key object (keyType: "default")
   * @param {Array} suggestions - Array of suggestion objects [{text, id}, ...]
   */
  async renderSuggestions(serialNumber, suggestionKey, suggestions) {
    try {
      if (!serialNumber || !suggestionKey) {
        logger.warn('FlexbarRenderer: Missing serialNumber or suggestionKey');
        return;
      }

      if (!Array.isArray(suggestions)) {
        logger.warn('FlexbarRenderer: suggestions is not an array');
        suggestions = [];
      }

      // Check if the first suggestion actually changed
      if (!this._suggestionChanged(suggestions)) {
        logger.info('FlexbarRenderer: First suggestion unchanged, skipping render');
        return;
      }

      // Only render the first suggestion
      const firstSuggestion = suggestions[0];

      if (!firstSuggestion) {
        // No suggestions, clear the display
        await this.clearSuggestions(serialNumber, suggestionKey);
        return;
      }

      const suggestionText = this._getSuggestionText(firstSuggestion);
      logger.info(`FlexbarRenderer: Rendering first suggestion: "${suggestionText}"`);

      const displayText = this._formatSuggestionText(suggestionText);
      
      // Update key appearance
      suggestionKey.title = displayText;
      suggestionKey.style.font = 'PingFang SC';
      suggestionKey.style = suggestionKey.style || {};
      suggestionKey.style.showTitle = true;
      suggestionKey.style.showIcon = false;
      suggestionKey.style.bgColor = this.colors.suggestion;
      suggestionKey.style.fgColor = this.colors.suggestionText;

      // Draw the updated key
      plugin.draw(serialNumber, suggestionKey, 'draw');
      
      // Update state
      this.lastSuggestion = { text: suggestionText, id: firstSuggestion.id };

      logger.info('FlexbarRenderer: Successfully rendered first suggestion');
    } catch (error) {
      logger.error('FlexbarRenderer: Error rendering suggestions:', error);
    }
  }

  /**
   * Render suggestions with debounce to prevent rapid updates
   * @param {string} serialNumber - Device serial number
   * @param {Object} suggestionKey - The suggestion key object
   * @param {Array} suggestions - Array of suggestion objects
   * @param {number} debounceMs - Debounce delay in ms (default: 100)
   */
  renderSuggestionsDebounced(serialNumber, suggestionKey, suggestions, debounceMs = 100) {
    if (this.renderDebounceTimer) {
      clearTimeout(this.renderDebounceTimer);
    }
    
    this.renderDebounceTimer = setTimeout(() => {
      this.renderSuggestions(serialNumber, suggestionKey, suggestions);
      this.renderDebounceTimer = null;
    }, debounceMs);
  }

  /**
   * Clear the suggestion display and restore default title
   * @param {string} serialNumber - Device serial number
   * @param {Object} suggestionKey - The suggestion key object
   */
  async clearSuggestions(serialNumber, suggestionKey) {
    try {
      if (!serialNumber || !suggestionKey) {
        logger.warn('FlexbarRenderer: Missing serialNumber or suggestionKey for clear');
        return;
      }

      logger.info('FlexbarRenderer: Clearing suggestion, restoring default title');

      // Restore default title
      suggestionKey.title = this.defaultTitle;
      suggestionKey.style = suggestionKey.style || {};
      suggestionKey.style.showTitle = true;
      suggestionKey.style.showIcon = false;
      suggestionKey.style.bgColor = this.colors.suggestion;
      suggestionKey.style.fgColor = this.colors.suggestionText;

      plugin.draw(serialNumber, suggestionKey, 'draw');
      
      // Update state
      this.lastSuggestion = null;

      logger.info(`FlexbarRenderer: Suggestion cleared, restored to "${this.defaultTitle}"`);
    } catch (error) {
      logger.error('FlexbarRenderer: Error clearing suggestion:', error);
    }
  }

  /**
   * Render connection status indicator
   * @param {string} serialNumber - Device serial number
   * @param {Object} statusKey - The status key object
   * @param {boolean} isConnected - Connection status
   */
  renderConnectionStatus(serialNumber, statusKey, isConnected) {
    try {
      if (!serialNumber || !statusKey) {
        logger.warn('FlexbarRenderer: Missing serialNumber or statusKey');
        return;
      }

      logger.info(`FlexbarRenderer: Rendering connection status: ${isConnected ? 'Connected' : 'Disconnected'}`);

      // Update key appearance
      statusKey.title = isConnected ? 'Connected' : 'Disconnected';
      statusKey.style = statusKey.style || {};
      statusKey.style.showTitle = true;
      statusKey.style.showIcon = false;
      statusKey.style.bgColor = isConnected ? this.colors.connected : this.colors.disconnected;
      statusKey.style.fgColor = '#FFFFFF';

      // Draw the updated key
      plugin.draw(serialNumber, statusKey, 'draw');

      logger.info(`FlexbarRenderer: Connection status rendered`);
    } catch (error) {
      logger.error('FlexbarRenderer: Error rendering connection status:', error);
    }
  }

  /**
   * Format context text for display
   * Truncates from the beginning and adds "..." prefix if too long
   * @param {string} text - Text to format
   * @returns {string} Formatted text
   */
  _formatContextText(text) {
    if (!text || typeof text !== 'string') return this.defaultContextTitle;
    // Replace multiple whitespace with single space
    let formatted = text.replace(/\s+/g, ' ').trim();
    if (!formatted) return this.defaultContextTitle;
    // If text is longer than maxContextLength, truncate from the beginning
    if (formatted.length > this.maxContextLength) {
      return '...' + formatted.substring(formatted.length - this.maxContextLength);
    }
    return formatted;
  }

  /**
   * Render context text (preceding text before cursor)
   * @param {string} serialNumber - Device serial number
   * @param {Object} contextKey - The context key object
   * @param {string} contextText - The context text to display
   */
  renderContextText(serialNumber, contextKey, contextText) {
    try {
      if (!serialNumber || !contextKey) {
        logger.warn('FlexbarRenderer: Missing serialNumber or contextKey');
        return;
      }

      // Check if context text actually changed
      if (contextText === this.lastContextText) {
        logger.info('FlexbarRenderer: Context text unchanged, skipping render');
        return;
      }

      logger.info(`FlexbarRenderer: Rendering context text: "${contextText || ''}"`);

      const displayText = this._formatContextText(contextText);
      
      // Update key appearance
      contextKey.title = displayText;
      contextKey.style.font = 'PingFang SC';
      contextKey.style = contextKey.style || {};
      contextKey.style.showTitle = true;
      contextKey.style.showIcon = false;
      contextKey.style.bgColor = this.colors.context;
      contextKey.style.fgColor = this.colors.contextText;

      // Draw the updated key
      plugin.draw(serialNumber, contextKey, 'draw');
      
      // Update state
      this.lastContextText = contextText;

      logger.info(`FlexbarRenderer: Context text rendered: "${displayText}"`);
    } catch (error) {
      logger.error('FlexbarRenderer: Error rendering context text:', error);
    }
  }

  /**
   * Clear context text and restore default
   * @param {string} serialNumber - Device serial number
   * @param {Object} contextKey - The context key object
   */
  clearContextText(serialNumber, contextKey) {
    try {
      if (!serialNumber || !contextKey) {
        logger.warn('FlexbarRenderer: Missing serialNumber or contextKey for clear');
        return;
      }

      logger.info('FlexbarRenderer: Clearing context text');

      // Restore default title
      contextKey.title = this.defaultContextTitle;
      contextKey.style = contextKey.style || {};
      contextKey.style.showTitle = true;
      contextKey.style.showIcon = false;
      contextKey.style.bgColor = this.colors.context;
      contextKey.style.fgColor = this.colors.contextText;

      plugin.draw(serialNumber, contextKey, 'draw');
      
      // Update state
      this.lastContextText = null;

      logger.info(`FlexbarRenderer: Context text cleared`);
    } catch (error) {
      logger.error('FlexbarRenderer: Error clearing context text:', error);
    }
  }

  /**
   * Get the current context text
   * @returns {string|null} The current context text or null
   */
  getCurrentContextText() {
    return this.lastContextText;
  }

  /**
   * Handle suggestion click with visual feedback
   * @param {string} serialNumber - Device serial number
   * @param {Object} suggestionKey - The suggestion key object
   * @returns {Object|null} The suggestion data if click is valid
   */
  handleSuggestionClick(serialNumber, suggestionKey) {
    try {
      if (!serialNumber || !suggestionKey) {
        logger.warn('FlexbarRenderer: Missing params for click handling');
        return null;
      }

      // Prevent duplicate clicks while feedback is showing
      if (this.isClicking) {
        logger.info('FlexbarRenderer: Click ignored - feedback in progress');
        return null;
      }

      // Check if we have a suggestion to click
      if (!this.lastSuggestion) {
        logger.info('FlexbarRenderer: Click ignored - no suggestion displayed');
        return null;
      }

      logger.info(`FlexbarRenderer: Handling suggestion click`);
      this.isClicking = true;

      // Store the current suggestion for return and restoration
      const clickedSuggestion = { ...this.lastSuggestion };

      // Show "Sending..." feedback
      suggestionKey.title = 'Sending...';
      suggestionKey.style = suggestionKey.style || {};
      suggestionKey.style.showTitle = true;
      suggestionKey.style.showIcon = false;
      suggestionKey.style.bgColor = this.colors.sending;
      suggestionKey.style.fgColor = '#FFFFFF';

      plugin.draw(serialNumber, suggestionKey, 'draw');

      // Restore original state after feedback duration
      setTimeout(() => {
        try {
          if (this.lastSuggestion) {
            suggestionKey.title = this._formatSuggestionText(this.lastSuggestion.text);
            suggestionKey.style.bgColor = this.colors.suggestion;
            suggestionKey.style.fgColor = this.colors.suggestionText;
            plugin.draw(serialNumber, suggestionKey, 'draw');
          }
        } catch (restoreError) {
          logger.error('FlexbarRenderer: Error restoring key state:', restoreError);
        }

        this.isClicking = false;
      }, this.clickFeedbackDuration);

      // Return the suggestion data for further processing
      return {
        id: clickedSuggestion.id,
        text: clickedSuggestion.text
      };
    } catch (error) {
      logger.error('FlexbarRenderer: Error handling suggestion click:', error);
      this.isClicking = false;
      return null;
    }
  }

  /**
   * Get the current displayed suggestion
   * @returns {Object|null} The current suggestion or null
   */
  getCurrentSuggestion() {
    return this.lastSuggestion;
  }

  /**
   * Reset renderer state (useful for reconnection scenarios)
   */
  reset() {
    this.isClicking = false;
    this.lastSuggestion = null;
    this.lastContextText = null;
    if (this.renderDebounceTimer) {
      clearTimeout(this.renderDebounceTimer);
      this.renderDebounceTimer = null;
    }
    logger.info('FlexbarRenderer: State reset');
  }
}

module.exports = FlexbarRenderer;
