/* İsraf qəbzləri: the teammate's receipts (with his "İş tapşırığı" work order),
   plus our "Həllər" block inside each receipt (src/legacy/receiptSolutions.js). */
import LegacyPage from "../legacy/LegacyPage.jsx";
export default function Receipts({ sub }) { return <LegacyPage page="receipts" sub={sub} />; }
