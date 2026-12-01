import { useEffect, useState } from "react";
import { Cookie, Settings2 } from "lucide-react";

const KEY = "ledgerly.cookie-consent.v1";

export default function CookieConsent() {
  const [saved, setSaved] = useState(false);
  const [settings, setSettings] = useState(false);

  useEffect(() => {
    try { setSaved(localStorage.getItem(KEY) !== null); }
    catch { setSaved(false); }
  }, []);

  function continueWithEssentialStorage() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        essential: true,
        savedAt: new Date().toISOString()
      }));
      setSaved(true);
      setSettings(false);
    } catch {
      // Keep the notice visible when browser storage is unavailable.
    }
  }

  if (saved && !settings) return null;

  return (
    <section className="ledgerly-cookie" role="region" aria-label="Privacy and browser storage notice">
      <div className="ledgerly-cookie-copy">
        <span className="ledgerly-cookie-icon"><Cookie size={19} /></span>
        <div>
          <strong>{settings ? "Your privacy preferences" : "Your privacy matters"}</strong>
          <p>
            LEDGERLY uses essential browser storage for core preferences and to remember this choice.
            Optional analytics and advertising cookies are not currently active.
            Read our <a href="/privacy.html">Privacy Policy</a> and{" "}
            <a href="/terms.html">Terms &amp; Conditions</a>.
          </p>
        </div>
      </div>
      {settings ? (
        <div className="ledgerly-cookie-settings">
          <p><b>Essential storage — always on</b></p>
          <p>Required for core application preferences. Optional analytics are not currently active.</p>
          <button type="button" className="ledgerly-cookie-primary" onClick={continueWithEssentialStorage}>Save and continue</button>
        </div>
      ) : (
        <div className="ledgerly-cookie-actions">
          <button type="button" className="ledgerly-cookie-secondary" onClick={() => setSettings(true)}><Settings2 size={14}/> Settings</button>
          <button type="button" className="ledgerly-cookie-primary" onClick={continueWithEssentialStorage}>Continue</button>
        </div>
      )}
    </section>
  );
}
