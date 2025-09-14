/* eslint-disable @typescript-eslint/no-namespace */
export namespace Browser {
  export namespace tabs {
    export interface Tab {
      /** The tab's loading status. */
      status?: `${TabStatus}` | undefined;
      /** The zero-based index of the tab within its window. */
      index: number;
      /** The ID of the tab that opened this tab, if any. This property is only present if the opener tab still exists. */
      openerTabId?: number | undefined;
      /** The title of the tab. This property is only present if the extension has the `"tabs"` permission or has host permissions for the page. */
      title?: string | undefined;
      /** The last committed URL of the main frame of the tab. This property is only present if the extension has the `"tabs"` permission or has host permissions for the page. May be an empty string if the tab has not yet committed. See also {@link Tab.pendingUrl}. */
      url?: string | undefined;
      /**
       * The URL the tab is navigating to, before it has committed. This property is only present if the extension has the `"tabs"` permission or has host permissions for the page and there is a pending navigation.
       * @since Chrome 79
       */
      pendingUrl?: string | undefined;
      /** Whether the tab is pinned. */
      pinned: boolean;
      /** Whether the tab is highlighted. */
      highlighted: boolean;
      /** The ID of the window that contains the tab. */
      windowId: number;
      /** Whether the tab is active in its window. Does not necessarily mean the window is focused. */
      active: boolean;
      /** The URL of the tab's favicon. This property is only present if the extension has the `tabs` permission or has host permissions for the page. It may also be an empty string if the tab is loading. */
      favIconUrl?: string | undefined;
      /**
       * Whether the tab is frozen. A frozen tab cannot execute tasks, including event handlers or timers. It is visible in the tab strip and its content is loaded in memory. It is unfrozen on activation.
       * @since Chrome 132
       */
      frozen: boolean;
      /** The ID of the tab. Tab IDs are unique within a browser session. Under some circumstances a tab may not be assigned an ID; for example, when querying foreign tabs using the {@link sessions} API, in which case a session ID may be present. Tab ID can also be set to `Browser.tabs.TAB_ID_NONE` for apps and devtools windows. */
      id?: number | undefined;
      /** Whether the tab is in an incognito window. */
      incognito: boolean;
      /**
       * Whether the tab is selected.
       * @deprecated since Chrome 33. Please use {@link Tab.highlighted}.
       */
      selected: boolean;
      /**
       * Whether the tab has produced sound over the past couple of seconds (but it might not be heard if also muted). Equivalent to whether the 'speaker audio' indicator is showing.
       * @since Chrome 45
       */
      audible?: boolean | undefined;
      /**
       * Whether the tab is discarded. A discarded tab is one whose content has been unloaded from memory, but is still visible in the tab strip. Its content is reloaded the next time it is activated.
       * @since Chrome 54
       */
      discarded: boolean;
      /**
       * Whether the tab can be discarded automatically by the browser when resources are low.
       * @since Chrome 54
       */
      autoDiscardable: boolean;
      /**
       * The tab's muted state and the reason for the last state change.
       * @since Chrome 46
       */
      mutedInfo?: MutedInfo | undefined;
      /** The width of the tab in pixels. */
      width?: number | undefined;
      /** The height of the tab in pixels. */
      height?: number | undefined;
      /** The session ID used to uniquely identify a tab obtained from the {@link sessions} API. */
      sessionId?: string | undefined;
      /**
       * The ID of the group that the tab belongs to.
       * @since Chrome 88
       */
      groupId: number;
      /**
       * The last time the tab became active in its window as the number of milliseconds since epoch.
       * @since Chrome 121
       */
      lastAccessed?: number | undefined;
    }

    /** The tab's loading status. */
    export enum TabStatus {
      UNLOADED = "unloaded",
      LOADING = "loading",
      COMPLETE = "complete",
    }

    /**
     * The tab's muted state and the reason for the last state change.
     * @since Chrome 46
     */
    export interface MutedInfo {
      /** Whether the tab is muted (prevented from playing sound). The tab may be muted even if it has not played or is not currently playing sound. Equivalent to whether the 'muted' audio indicator is showing. */
      muted: boolean;
      /* The reason the tab was muted or unmuted. Not set if the tab's mute state has never been changed. */
      reason?: `${MutedInfoReason}` | undefined;
      /** The ID of the extension that changed the muted state. Not set if an extension was not the reason the muted state last changed. */
      extensionId?: string | undefined;
    }

    /**
     * An event that caused a muted state change.
     * @since Chrome 46
     */
    export enum MutedInfoReason {
      /** A user input action set the muted state. */
      USER = "user",
      /** Tab capture was started, forcing a muted state change. */
      CAPTURE = "capture",
      /** An extension set the muted state. */
      EXTENSION = "extension",
    }
  }
}
