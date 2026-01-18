/**
 * FlexbarClient - WebSocket client for Flexbar device integration
 *
 * Connects to the LoomFlexbarPlugin WebSocket server to:
 * 1. Send suggestions to be displayed on Flexbar
 * 2. Receive click events when user taps a suggestion on Flexbar
 */

import { Suggestion } from "@loom/shared";
import { flexbarEnabled, flexbarServerUrl } from "@/lib/storage";
import { sendMessage, onMessage, FlexbarStatus } from "@/lib/message";

// WebSocket message types
interface SuggestionsUpdateMessage {
  type: "suggestions_update";
  data: {
    suggestions: Suggestion[];
    visible: boolean;
  };
}

interface StatusUpdateMessage {
  type: "status_update";
  data: {
    connected: boolean;
    version: string;
  };
}

interface SuggestionClickedMessage {
  type: "suggestion_clicked";
  data: {
    suggestionId: string;
  };
}

type FlexbarOutgoingMessage = SuggestionsUpdateMessage | StatusUpdateMessage;
type FlexbarIncomingMessage = SuggestionClickedMessage;

type ConnectionState = "disconnected" | "connecting" | "connected";

const LOG_PREFIX = "[flexbar-client]";
const VERSION = "1.0.0";
const RECONNECT_DELAY = 5000;

class FlexbarClient {
  private static instance: FlexbarClient;

  private ws: WebSocket | null = null;
  private connectionState: ConnectionState = "disconnected";
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private enabled = false;
  private serverUrl = "ws://localhost:7788";

  // Cache of current suggestions for reconnect sync and click handling
  private currentSuggestions: Suggestion[] = [];

  private constructor() {
    this.init();
  }

  /**
   * Initialize the client by loading configuration and setting up watchers
   */
  private async init() {
    // Load initial configuration
    this.enabled = (await flexbarEnabled.getValue()) ?? false;
    this.serverUrl =
      (await flexbarServerUrl.getValue()) ?? "ws://localhost:7788";

    console.log(LOG_PREFIX, "Initialized", {
      enabled: this.enabled,
      serverUrl: this.serverUrl,
    });

    // Watch for configuration changes
    flexbarEnabled.watch((newValue) => {
      const wasEnabled = this.enabled;
      this.enabled = newValue ?? false;

      console.log(LOG_PREFIX, "Config changed: enabled =", this.enabled);

      if (this.enabled && !wasEnabled) {
        this.connect();
      } else if (!this.enabled && wasEnabled) {
        this.disconnect();
      }
    });

    flexbarServerUrl.watch((newValue) => {
      const newUrl = newValue ?? "ws://localhost:7788";
      if (newUrl !== this.serverUrl) {
        this.serverUrl = newUrl;
        console.log(LOG_PREFIX, "Config changed: serverUrl =", this.serverUrl);

        // Reconnect with new URL if enabled
        if (this.enabled) {
          this.disconnect();
          this.connect();
        }
      }
    });

    // Set up message handler for getFlexbarStatus
    onMessage("getFlexbarStatus", () => {
      return this.getStatus();
    });

    // Auto-connect if enabled
    if (this.enabled) {
      this.connect();
    }
  }

  /**
   * Connect to the Flexbar WebSocket server
   */
  public connect() {
    if (this.connectionState !== "disconnected") {
      console.log(LOG_PREFIX, "Already connected or connecting");
      return;
    }

    if (!this.enabled) {
      console.log(LOG_PREFIX, "Flexbar integration disabled, not connecting");
      return;
    }

    console.log(LOG_PREFIX, "Connecting to", this.serverUrl);
    this.connectionState = "connecting";

    try {
      this.ws = new WebSocket(this.serverUrl);
      this.setupWebSocketHandlers();
    } catch (error) {
      console.error(LOG_PREFIX, "Failed to create WebSocket:", error);
      this.connectionState = "disconnected";
      this.scheduleReconnect();
    }
  }

  /**
   * Disconnect from the Flexbar WebSocket server
   */
  public disconnect() {
    console.log(LOG_PREFIX, "Disconnecting");

    // Cancel any pending reconnect
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    // Close the WebSocket
    if (this.ws) {
      this.ws.onclose = null; // Prevent reconnect on manual close
      this.ws.close();
      this.ws = null;
    }

    this.connectionState = "disconnected";
  }

  /**
   * Set up WebSocket event handlers
   */
  private setupWebSocketHandlers() {
    if (!this.ws) return;

    this.ws.onopen = () => {
      console.log(LOG_PREFIX, "Connected");
      this.connectionState = "connected";

      // Send status update
      this.sendStatusUpdate();

      // Send cached suggestions if any
      if (this.currentSuggestions.length > 0) {
        this.sendSuggestions(this.currentSuggestions, true);
      }
    };

    this.ws.onclose = (event) => {
      console.log(LOG_PREFIX, "Connection closed", {
        code: event.code,
        reason: event.reason,
      });
      this.connectionState = "disconnected";
      this.ws = null;

      // Schedule reconnect if still enabled
      if (this.enabled) {
        this.scheduleReconnect();
      }
    };

    this.ws.onerror = (error) => {
      console.error(LOG_PREFIX, "WebSocket error:", error);
    };

    this.ws.onmessage = (event) => {
      this.handleMessage(event.data);
    };
  }

  /**
   * Handle incoming WebSocket messages
   */
  private handleMessage(data: string) {
    try {
      const message = JSON.parse(data) as FlexbarIncomingMessage;

      if (!this.validateMessage(message)) {
        console.warn(LOG_PREFIX, "Invalid message received:", message);
        return;
      }

      console.log(LOG_PREFIX, "Received message:", message);

      if (message.type === "suggestion_clicked") {
        this.handleSuggestionClicked(message.data.suggestionId);
      }
    } catch (error) {
      console.error(LOG_PREFIX, "Failed to parse message:", error);
    }
  }

  /**
   * Validate incoming message structure
   */
  private validateMessage(message: unknown): message is FlexbarIncomingMessage {
    if (!message || typeof message !== "object") return false;

    const msg = message as Record<string, unknown>;
    if (typeof msg.type !== "string") return false;

    if (msg.type === "suggestion_clicked") {
      const data = msg.data as Record<string, unknown> | undefined;
      return data !== undefined && typeof data.suggestionId === "string";
    }

    return false;
  }

  /**
   * Handle suggestion click from Flexbar
   */
  private async handleSuggestionClicked(suggestionId: string) {
    console.log(LOG_PREFIX, "Suggestion clicked:", suggestionId);

    // Find the suggestion in cache
    const suggestion = this.currentSuggestions.find(
      (s) => s.id === suggestionId,
    );

    if (!suggestion) {
      console.warn(
        LOG_PREFIX,
        "Clicked suggestion not found in cache:",
        suggestionId,
      );
      return;
    }

    // Get the active tab
    try {
      const tabs = await browser.tabs.query({
        active: true,
        currentWindow: true,
      });
      const activeTab = tabs[0];

      if (!activeTab?.id) {
        console.warn(LOG_PREFIX, "No active tab found");
        return;
      }

      // Send acceptSuggestion message to content script
      console.log(LOG_PREFIX, "Sending acceptSuggestion to tab:", activeTab.id);
      await sendMessage("acceptSuggestion", suggestion, activeTab.id);
    } catch (error) {
      console.error(LOG_PREFIX, "Failed to send acceptSuggestion:", error);
    }
  }

  /**
   * Schedule a reconnect attempt with fixed delay
   */
  private scheduleReconnect() {
    if (!this.enabled) {
      console.log(LOG_PREFIX, "Flexbar disabled, skipping reconnect");
      return;
    }

    console.log(LOG_PREFIX, `Scheduling reconnect in ${RECONNECT_DELAY}ms`);

    this.reconnectTimer = setTimeout(() => {
      this.connect();
    }, RECONNECT_DELAY);
  }

  /**
   * Send status update to Flexbar
   */
  private sendStatusUpdate() {
    const message: StatusUpdateMessage = {
      type: "status_update",
      data: {
        connected: true,
        version: VERSION,
      },
    };
    this.send(message);
  }

  /**
   * Send suggestions to Flexbar
   */
  public sendSuggestions(suggestions: Suggestion[], visible: boolean) {
    // Update cache
    this.currentSuggestions = suggestions;

    if (this.connectionState !== "connected") {
      console.log(
        LOG_PREFIX,
        "Not connected, caching suggestions for later sync",
      );
      return;
    }

    const message: SuggestionsUpdateMessage = {
      type: "suggestions_update",
      data: {
        suggestions,
        visible,
      },
    };

    console.log(LOG_PREFIX, "Sending suggestions:", suggestions.length);
    this.send(message);
  }

  /**
   * Send a message to Flexbar
   */
  private send(message: FlexbarOutgoingMessage) {
    if (!this.ws || this.connectionState !== "connected") {
      console.log(LOG_PREFIX, "Cannot send - not connected");
      return;
    }

    try {
      this.ws.send(JSON.stringify(message));
    } catch (error) {
      console.error(LOG_PREFIX, "Failed to send message:", error);
    }
  }

  /**
   * Get current connection status
   */
  public getStatus(): FlexbarStatus {
    return {
      enabled: this.enabled,
      connected: this.connectionState === "connected",
    };
  }

  /**
   * Get the singleton instance
   */
  public static getInstance(): FlexbarClient {
    if (!FlexbarClient.instance) {
      FlexbarClient.instance = new FlexbarClient();
    }
    return FlexbarClient.instance;
  }
}

// Export singleton instance
const flexbarClient = FlexbarClient.getInstance();

export default flexbarClient;
