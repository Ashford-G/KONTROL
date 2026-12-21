import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import AuthGate from "./AuthGate";
import CookieConsent from "./CookieConsent";
import { TeamManagementBridge } from "./TeamManagementOverlay";
import SubscriptionManagementBridge from "./SubscriptionManagementBridge";
import InvitePasswordSetup from "./InvitePasswordSetup";
import { init3DInteractions } from "./ui3d";
import "./styles.css";
import "./styles-cookie-consent.css";
import "./mobile-layout-fix.css";
import "./modern-refresh.css";

init3DInteractions();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <>
      <AuthGate>
        <>
          <App />
          <TeamManagementBridge />
          <SubscriptionManagementBridge />
          <InvitePasswordSetup />
        </>
      </AuthGate>
      <CookieConsent />
    </>
  </React.StrictMode>
);
