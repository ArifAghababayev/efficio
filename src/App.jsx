import { useEffect } from "react";
import { useApp } from "./store.jsx";
import { useRoute } from "./ui.jsx";
import Landing from "./pages/Landing.jsx";
import Shell from "./app/Shell.jsx";

export const PAGES = ["overview", "flow", "receipts", "optimize", "idea", "equipment", "reports", "clean", "data", "settings"];

export default function App() {
  const { lang } = useApp();
  const [path, go] = useRoute();
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { scrollTo(0, 0); }, [path.split("/").slice(0, 3).join("/")]);

  if (path.startsWith("/app")) {
    const [, , page = "overview", sub = "0"] = path.split("/");
    return <Shell page={PAGES.includes(page) ? page : "overview"} sub={+sub || 0} />;
  }
  if (path === "/login") { go("/"); return null; }
  return <Landing />;
}
