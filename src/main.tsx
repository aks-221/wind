import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./stores/themeStore"; // Initialize theme on load

createRoot(document.getElementById("root")!).render(<App />);
