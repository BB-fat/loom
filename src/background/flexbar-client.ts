/**
 * FlexbarClient - WebSocket client for Flexbar device integration
 *
 * Connects to the LoomFlexbarPlugin WebSocket server to:
 * 1. Send suggestions to be displayed on Flexbar
 * 2. Receive click events when user taps a suggestion on Flexbar
 *
 * The client always attempts to connect. Suggestion display is controlled
 * by the flexbarSuggestionEnabled toggle.
 */

import { Suggestion } from "@loom/shared";
import { flexbarServerUrl, flexbarSuggestionEnabled } from "@/lib/storage";
import { sendMessage, onMessage, FlexbarStatus } from "@/lib/message";

// WebSocket message types
interface SuggestionsUpdateMessage {
  type: "suggestions_update";
  data: {
    suggestions: Suggestion[];
    visible: boolean;
    contextText?: string;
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
  private serverUrl = "ws://localhost:7788";
  private suggestionEnabled = true;

  // Cache of current suggestions for reconnect sync and click handling
  private currentSuggestions: Suggestion[] = [];
  private currentContextText: string | undefined;

  private constructor() {
    this.init();
  }

  /**
   * Initialize the client by loading configuration and setting up watchers
   */
  private async init() {
    // Load initial configuration
    this.serverUrl =
      (await flexbarServerUrl.getValue()) ?? "ws://localhost:7788";
    this.suggestionEnabled =
      (await flexbarSuggestionEnabled.getValue()) ?? true;

    console.log(LOG_PREFIX, "Initialized", {
      serverUrl: this.serverUrl,
      suggestionEnabled: this.suggestionEnabled,
    });

    // Watch for server URL changes
    flexbarServerUrl.watch((newValue) => {
      const newUrl = newValue ?? "ws://localhost:7788";
      if (newUrl !== this.serverUrl) {
        this.serverUrl = newUrl;
        console.log(LOG_PREFIX, "Config changed: serverUrl =", this.serverUrl);

        // Reconnect with new URL
        this.disconnect();
        this.connect();
      }
    });

    // Watch for suggestion enabled changes
    flexbarSuggestionEnabled.watch((newValue) => {
      this.suggestionEnabled = newValue ?? true;
      console.log(
        LOG_PREFIX,
        "Config changed: suggestionEnabled =",
        this.suggestionEnabled,
      );
    });

    // Set up message handler for getFlexbarStatus
    onMessage("getFlexbarStatus", () => {
      return this.getStatus();
    });

    // Always auto-connect on startup
    this.connect();
  }

  /**
   * Connect to the Flexbar WebSocket server
   */
  public connect() {
    if (this.connectionState !== "disconnected") {
      console.log(LOG_PREFIX, "Already connected or connecting");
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

      // Send cached suggestions if any and suggestion enabled
      if (this.currentSuggestions.length > 0 && this.suggestionEnabled) {
        this.sendSuggestions(
          this.currentSuggestions,
          true,
          this.currentContextText,
        );
      }
    };

    this.ws.onclose = (event) => {
      console.log(LOG_PREFIX, "Connection closed", {
        code: event.code,
        reason: event.reason,
      });
      this.connectionState = "disconnected";
      this.ws = null;

      // Always schedule reconnect
      this.scheduleReconnect();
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
  public sendSuggestions(
    suggestions: Suggestion[],
    visible: boolean,
    contextText?: string,
  ) {
    // Update cache
    this.currentSuggestions = suggestions;
    this.currentContextText = contextText;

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
        contextText,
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
      connected: this.connectionState === "connected",
      suggestionEnabled: this.suggestionEnabled,
    };
  }

  /**
   * Check if suggestions should be sent to Flexbar
   * Requires both connection AND suggestion toggle enabled
   */
  public shouldSendSuggestions(): boolean {
    return this.connectionState === "connected" && this.suggestionEnabled;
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
