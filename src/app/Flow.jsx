/* "İsraf necə tapıldı": the teammate's 16-step map and day-by-day proof. */
import LegacyPage from "../legacy/LegacyPage.jsx";

export default function Flow({ sub }) {
  return <LegacyPage page="flow" sub={Math.min(sub, 1)} />;
}
