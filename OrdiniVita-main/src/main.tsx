import "./index.css";
import App from "./App.tsx";
import { createRoot } from "react-dom/client";
import ErrorBoundary from "./components/system/ErrorBoundary";

createRoot(document.getElementById("root")!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
