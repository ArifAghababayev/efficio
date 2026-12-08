/* İsraf necə tapıldı: his 16-step map and day-by-day proof, plus our XGBoost analysis as a third tab. */
import { useState } from "react";
import LegacyPage from "../legacy/LegacyPage.jsx";
import { useApp } from "../store.jsx";
import { Seg } from "../ui.jsx";
import Ai from "./Ai.jsx";

function AiTab() {
  const { t } = useApp();
  const [inner, setInner] = useState(0);
  return (
    <div className="space-y-5">
      <Seg items={[[0, t.s_ai_find], [1, t.s_ai_cause], [2, t.s_ai_model]]} value={inner} onChange={setInner} />
      <Ai sub={inner} />
    </div>
  );
}

export default function Flow({ sub }) {
  return sub === 2 ? <AiTab /> : <LegacyPage page="flow" sub={sub} />;
}
