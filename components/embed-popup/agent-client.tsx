"use client";

/**
 * Agent Client Component
 * Main entry point for the voice agent popup/iframe
 *
 * This component has been refactored to use modular hooks from:
 * @see ./agent-logic/hooks/
 */

import { useEffect, useMemo, useState } from "react";
import { Room, RoomEvent, setLogLevel } from "livekit-client";

if (typeof window !== "undefined") {
  setLogLevel("error");
}
import {
  RoomAudioRenderer,
  RoomContext,
  StartAudio,
} from "@livekit/components-react";
import { Trigger } from "@/components/embed-popup/trigger";
import useConnectionDetails from "@/hooks/use-connection-details";
import { type AppConfig, EmbedErrorDetails } from "@/lib/types";
import "@/utils/siteAutomation";
import "@/utils/interactiveDomSerializer";
import { useRpcMethod } from "@/hooks/use-rpc-method";
import { rpcHandlers } from "@/components/embed-popup/rpc-handlers";

declare global {
  interface Window {
    __popupOpen?: boolean;
  }
}

// Import modular hooks
import {
  useCookieState,
  useTabSync,
  useRoomEvents,
  useRoomConnection,
  usePopupModeEvents,
  useIframeModeEvents,
  useDOMChangeDetection,
  useAgentDetection,
  usePopupToggle,
} from "@/components/embed-popup/agent-logic/hooks";

export type EmbedFixedAgentClientProps = {
  appConfig: AppConfig;
};

function AgentClient({ appConfig }: EmbedFixedAgentClientProps) {
  const room = useMemo(() => new Room(), []);
  const [error, setError] = useState<EmbedErrorDetails | null>(null);

  // Cookie-based state management
  const { popupOpen, setPopupOpen } = useCookieState();

  // Expose popup state globally so iframe wrapper/resize logic can know if the agent is open
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.__popupOpen = popupOpen;
    }
  }, [popupOpen]);

  // Popup toggle logic
  const {
    isManualCloseRef,
    handleTogglePopup,
  } = usePopupToggle({ setPopupOpen, setError });

  // Connection details hook
  const {
    connectionDetails,
    error: connectionError,
    existingOrRefreshConnectionDetails,
  } = useConnectionDetails(appConfig);

  // Handle connection error
  useEffect(() => {
    if (connectionError) {
      setError({
        title: "Failed to connect to server",
        description: connectionError.message,
      });
    }
  }, [connectionError]);

  // Tab synchronization (heartbeat + takeover)
  const { tabId } = useTabSync({
    popupOpen,
    room,
    onTakeover: () => {
      isManualCloseRef.current = false;
      setPopupOpen(false);
    },
  });

  // Room events (disconnect, media errors)
  useRoomEvents({
    room,
    popupOpen,
    isManualCloseRef,
    setError,
  });

  // Room connection management
  useRoomConnection({
    room,
    popupOpen,
    appConfig,
    connectionDetails,
    existingOrRefreshConnectionDetails,
    isManualCloseRef,
    tabId,
    setError,
  });

  // Popup mode event listeners
  usePopupModeEvents({
    popupOpen,
    isManualCloseRef,
  });

  // Iframe mode event listeners
  useIframeModeEvents({
    popupOpen,
    room,
    connectionDetails,
    isManualCloseRef,
    setPopupOpen,
  });

  // DOM change detection
  useDOMChangeDetection({
    room,
    popupOpen,
  });

  // Agent detection and initial DOM RPC
  useAgentDetection({
    room,
    popupOpen,
    setError,
  });

  // Publish visitor attributes (`lang`, `page.route`) when connected so Khulood knows context immediately
  useEffect(() => {
    const syncAttributes = () => {
      if (room.state !== "connected") return;
      try {
        const win = window as unknown as {
          __iframeDOMData?: { url?: string | null } | null;
          __khuloodLang?: "ar" | "en";
          __khuloodRoute?: string;
        };
        let route = win.__khuloodRoute || "/";
        if (!win.__khuloodRoute && win.__iframeDOMData?.url) {
          try {
            const parsed = new URL(win.__iframeDOMData.url);
            route = parsed.pathname + parsed.search;
          } catch {
            // keep default
          }
        } else if (!win.__khuloodRoute && typeof window !== "undefined") {
          route = window.location.pathname || "/";
        }
        const lang = win.__khuloodLang === "en" ? "en" : "ar";
        room.localParticipant
          .setAttributes({
            lang,
            "page.route": route,
          })
          .catch(() => {});
      } catch {
        // ignore attribute sync errors
      }
    };

    if (room.state === "connected") {
      syncAttributes();
    }
    room.on(RoomEvent.Connected, syncAttributes);
    return () => {
      room.off(RoomEvent.Connected, syncAttributes);
    };
  }, [room]);

  // Register Khulood v1 RPC methods
  useRpcMethod({
    room,
    popupOpen,
    methodName: "shawarma.navigate",
    handler: rpcHandlers.shawarmaNavigate,
  });

  useRpcMethod({
    room,
    popupOpen,
    methodName: "shawarma.search",
    handler: rpcHandlers.shawarmaSearch,
  });

  useRpcMethod({
    room,
    popupOpen,
    methodName: "shawarma.cart.add",
    handler: rpcHandlers.shawarmaCartAdd,
  });

  useRpcMethod({
    room,
    popupOpen,
    methodName: "shawarma.cart.update",
    handler: rpcHandlers.shawarmaCartUpdate,
  });

  // Register general DOM automation RPC methods
  useRpcMethod({
    room,
    popupOpen,
    methodName: "navigate",
    handler: rpcHandlers.navigate,
  });

  useRpcMethod({
    room,
    popupOpen,
    methodName: "click_button",
    handler: rpcHandlers.click_button,
  });

  useRpcMethod({
    room,
    popupOpen,
    methodName: "fill_input",
    handler: rpcHandlers.fill_input,
  });

  useRpcMethod({
    room,
    popupOpen,
    methodName: "set_radio",
    handler: rpcHandlers.set_radio,
  });

  useRpcMethod({
    room,
    popupOpen,
    methodName: "set_checkbox",
    handler: rpcHandlers.set_checkbox,
  });

  useRpcMethod({
    room,
    popupOpen,
    methodName: "select_option",
    handler: rpcHandlers.select_option,
  });

  useRpcMethod({
    room,
    popupOpen,
    methodName: "open_mat_select",
    handler: rpcHandlers.open_mat_select,
  });

  useRpcMethod({
    room,
    popupOpen,
    methodName: "select_mat_option",
    handler: rpcHandlers.select_mat_option,
  });

  useRpcMethod({
    room,
    popupOpen,
    methodName: "fill_booking_form",
    handler: rpcHandlers.fill_booking_form,
  });

  useRpcMethod({
    room,
    popupOpen,
    methodName: "select_stations",
    handler: rpcHandlers.select_stations,
  });

  useRpcMethod({
    room,
    popupOpen,
    methodName: "set_trip_type_and_date",
    handler: rpcHandlers.set_trip_type_and_date,
  });

  useRpcMethod({
    room,
    popupOpen,
    methodName: "set_passengers",
    handler: rpcHandlers.set_passengers,
  });

  useRpcMethod({
    room,
    popupOpen,
    methodName: "checkout",
    handler: rpcHandlers.checkout,
  });

  return (
    <RoomContext.Provider value={room}>
      <RoomAudioRenderer />
      <StartAudio label="Start Audio" />

      <Trigger
        error={error}
        popupOpen={popupOpen}
        onToggle={handleTogglePopup}
      />
    </RoomContext.Provider>
  );
}

export default AgentClient;
