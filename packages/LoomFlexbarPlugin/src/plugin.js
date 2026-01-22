const { plugin, logger, pluginPath, resourcesPath } = require("@eniac/flexdesigner")
const WebSocketServerModule = require('./modules/websocket-server');
const SuggestionManager = require('./modules/suggestion-manager');
const ConnectionStatus = require('./modules/connection-status');
const FlexbarRenderer = require('./modules/flexbar-renderer');

// Configuration
const CONFIG = {
  websocket: {
    port: 7788
  },
  renderer: {
    maxSuggestions: 1,
    maxTextLength: 50,
    clickFeedbackDuration: 500,
    renderDebounceMs: 100,
    defaultTitle: 'Loom AI'
  }
};

// Modules
const wsServer = new WebSocketServerModule({ port: CONFIG.websocket.port });
const suggestionManager = new SuggestionManager();
const connectionStatus = new ConnectionStatus();
const flexbarRenderer = new FlexbarRenderer(CONFIG.renderer);

// Store key data
const keyData = {}

// Track device connection for WS lifecycle (device.status transitions)
let hadConnectedDevice = false

const CIDS = {
  COUNTER: 'com.bbfat.loomflexbarplugin.counter',
  STATUS: 'com.bbfat.loomflexbarplugin.status',
  SUGGESTIONS: 'com.bbfat.loomflexbarplugin.suggestions',
  CONTEXT: 'com.bbfat.loomflexbarplugin.context'
};

// Helper: Find keys by CID
function findKeysByCid(cid) {
  return Object.values(keyData).filter(key => key.cid === cid);
}

// Helper: Get first key by CID
function getFirstKeyByCid(cid) {
  const keys = findKeysByCid(cid);
  return keys.length > 0 ? keys[0] : null;
}

// Helper:是否有已连接的 Flexbar 设备（依 Flex SDK device.status）
function hasConnectedDevice(devices) {
  if (!Array.isArray(devices)) return false;
  return devices.some((d) => d.status === 'connected');
}

// WebSocket -> SuggestionManager / ConnectionStatus
wsServer.registerHandler('suggestions_update', (data, ws) => {
  suggestionManager.updateSuggestions(data.suggestions);
  
  // Update context text on all context keys
  const contextText = data.contextText;
  const contextKeys = findKeysByCid(CIDS.CONTEXT);
  if (contextKeys.length > 0) {
    logger.info(`Rendering context text to ${contextKeys.length} context key(s): "${contextText || ''}"`);
    for (const contextKey of contextKeys) {
      flexbarRenderer.renderContextText(
        contextKey.serialNumber,
        contextKey,
        contextText
      );
    }
  }
});

wsServer.registerHandler('status_update', (data, ws) => {
  logger.info('Received status update:', data);
  
  // When Loom sends status_update, it confirms the connection is established
  // Force update the connection status display on all status keys
  if (data.connected) {
    logger.info('Loom confirmed connection, updating Flexbar status display');
    
    // Update all status keys to show connected state
    for (const uid in keyData) {
      const key = keyData[uid];
      if (key.cid === CIDS.STATUS) {
        flexbarRenderer.renderConnectionStatus(key.serialNumber, key, true);
      }
    }
  }
});

wsServer.setConnectionChangeCallback((count) => {
  connectionStatus.updateConnectionCount(count);
  
  // Clear suggestions when disconnected
  if (count === 0) {
    suggestionManager.clearSuggestions();
  }
});

// SuggestionManager -> Update Flexbar via Renderer
suggestionManager.setSuggestionsChangeCallback((suggestions) => {
  logger.info(`Suggestions updated: ${suggestions.length} items`);
  logger.info(`Current keyData keys: ${Object.keys(keyData).join(', ') || '(empty)'}`);
  
  // Find ALL suggestions keys and render to each
  const suggestionsKeys = findKeysByCid(CIDS.SUGGESTIONS);
  logger.info(`Found ${suggestionsKeys.length} suggestions key(s)`);
  
  if (suggestionsKeys.length > 0) {
    for (const suggestionsKey of suggestionsKeys) {
      logger.info(`Rendering to suggestions key: ${suggestionsKey.uid}, serialNumber: ${suggestionsKey.serialNumber}`);
      flexbarRenderer.renderSuggestionsDebounced(
        suggestionsKey.serialNumber,
        suggestionsKey,
        suggestions,
        CONFIG.renderer.renderDebounceMs
      );
    }
  } else {
    logger.warn('Suggestions key not found in keyData - device may not be connected yet');
  }
});

// ConnectionStatus -> Update Flexbar via Renderer
connectionStatus.setStatusChangeCallback((isConnected) => {
  logger.info(`Connection status changed: ${isConnected ? 'Connected' : 'Disconnected'}`);
  
  // Update all status keys
  for (const uid in keyData) {
    const key = keyData[uid];
    if (key.cid === CIDS.STATUS) {
      flexbarRenderer.renderConnectionStatus(key.serialNumber, key, isConnected);
    }
  }
  
  // Clear suggestions and context when disconnected
  if (!isConnected) {
    const suggestionsKey = getFirstKeyByCid(CIDS.SUGGESTIONS);
    if (suggestionsKey) {
      // Pass true to refresh and show empty state
      flexbarRenderer.clearSuggestions(suggestionsKey.serialNumber, suggestionsKey, true);
    }
    
    // Clear context keys
    const contextKeys = findKeysByCid(CIDS.CONTEXT);
    for (const contextKey of contextKeys) {
      flexbarRenderer.clearContextText(contextKey.serialNumber, contextKey);
    }
  }
});

/**
 * Called when current active window changes
 * {
 *    "status": "changed",
 *    "oldWin": OldWindow,
 *    "newWin": NewWindow
 * }
 */
plugin.on('system.actwin', (payload) => {
    logger.info('Active window changed:', payload)
})

/**
 * Called when received message from UI send by this.$fd.sendToBackend
 * @param {object} payload message sent from UI
 */
plugin.on('ui.message', async (payload) => {
    logger.info('Received message from UI:', payload)
    return 'Hello from plugin backend!'
})

/**
 * Called when device status changes (Flex SDK).
 * devices[] items have serialNumber, status (e.g. 'connected'), deviceData, etc.
 * WS lifecycle: run only when ≥1 device has status === 'connected'.
 */
plugin.on('device.status', (devices) => {
  logger.info('Device status changed:', devices)
  const hasConnected = hasConnectedDevice(devices)
  const wasConnected = hadConnectedDevice
  hadConnectedDevice = hasConnected

  if (wasConnected && !hasConnected) {
    if (wsServer.isRunning()) {
      wsServer.stop(() => {
        for (const uid of Object.keys(keyData)) delete keyData[uid]
        flexbarRenderer.reset()
        logger.info('WS stopped: no Flexbar connected')
      })
    }
  } else if (!wasConnected && hasConnected) {
    if (!wsServer.isRunning()) {
      wsServer.start()
      logger.info('WS started: Flexbar connected')
    }
  }
})


/**
 * Called when a plugin key is loaded
 * @param {Object} payload alive key data
 * {
 *  serialNumber: '',
 *  keys: []
 * }
 */
plugin.on('plugin.alive', (payload) => {
    logger.info('Plugin alive:', payload)
    logger.info(`Received ${payload.keys.length} keys from device ${payload.serialNumber}`)
    
    for (let key of payload.keys) {
      // Store serialNumber with key for async updates
      key.serialNumber = payload.serialNumber;
      keyData[key.uid] = key
      logger.info(`Stored key: uid=${key.uid}, cid=${key.cid}`)
      
      if (key.cid === CIDS.COUNTER) {
          // Counter key initialization
          keyData[key.uid].counter = parseInt(key.data.rangeMin)
          key.style.showIcon = false
          key.style.showTitle = true
          key.title = 'Click Me!'
          plugin.draw(payload.serialNumber, key, 'draw')
      } else if (key.cid === CIDS.STATUS) {
          // Status key initialization via renderer
          flexbarRenderer.renderConnectionStatus(
            payload.serialNumber, 
            key, 
            connectionStatus.isConnected()
          );
      } else if (key.cid === CIDS.SUGGESTIONS) {
          logger.info('Suggestions key registered, checking for pending suggestions...');
          // If we have existing suggestions, render them
          const currentSuggestions = suggestionManager.getSuggestions();
          logger.info(`Current suggestions count: ${currentSuggestions.length}`);
          if (currentSuggestions.length > 0) {
            logger.info('Rendering pending suggestions to newly registered key');
            flexbarRenderer.renderSuggestions(
              payload.serialNumber,
              key,
              currentSuggestions
            );
          } else {
            // No suggestions, show default title
            key.title = CONFIG.renderer.defaultTitle;
            key.style.showTitle = true;
            key.style.showIcon = false;
            plugin.draw(payload.serialNumber, key, 'draw');
          }
          logger.info('Suggestions container initialized');
      } else if (key.cid === CIDS.CONTEXT) {
          logger.info('Context key registered');
          // Initialize context key with default state
          flexbarRenderer.renderContextText(
            payload.serialNumber,
            key,
            flexbarRenderer.getCurrentContextText()
          );
          logger.info('Context key initialized');
      }
    }
    
    logger.info(`Total keys in keyData: ${Object.keys(keyData).length}`)
})


/**
 * Called when user interacts with a key
 * @param {object} payload key data 
 * {
 *  serialNumber, 
 *  data
 * }
 */
plugin.on('plugin.data', (payload) => {
    logger.info('Received plugin.data:', payload)
    const data = payload.data
    const key = data.key
    
    // Ensure key in keyData has serialNumber if missed
    if (keyData[key.uid]) {
        keyData[key.uid].serialNumber = payload.serialNumber;
    }

    if (key.cid === CIDS.COUNTER) {
      // Counter key click handling
      key.style.showIcon = false
      key.style.showTitle = true
      keyData[key.uid].counter++
      if (keyData[key.uid].counter > parseInt(key.data.rangeMax)) {
          keyData[key.uid].counter = parseInt(key.data.rangeMin)
      }
      key.title = keyData[key.uid].counter.toString()
      plugin.draw(payload.serialNumber, key, 'draw')
    } else if (key.cid === CIDS.SUGGESTIONS) {
      // Default key click - handle via renderer
      logger.info('Suggestion button clicked');
      
      // Find the suggestion key
      const suggestionKey = keyData[key.uid] || key;
      
      // Handle click with visual feedback
      const clickedSuggestion = flexbarRenderer.handleSuggestionClick(
        payload.serialNumber,
        suggestionKey
      );
      
      // If valid click, send to Loom extension
      if (clickedSuggestion) {
        wsServer.sendToAll('suggestion_clicked', {
          suggestionId: clickedSuggestion.id
        });
        logger.info('Sent suggestion_clicked to Loom extension:', clickedSuggestion);
      }
    }
})

// Connect to flexdesigner and start the plugin
plugin.start()

;(async () => {
  let devices = []
  try {
    devices = await plugin.getDeviceStatus()
  } catch (e) {
    logger.warn('getDeviceStatus failed', e)
  }
  hadConnectedDevice = hasConnectedDevice(devices)
  if (hadConnectedDevice) {
    wsServer.start()
    logger.info('WS started at init: Flexbar already connected')
  }
})()
