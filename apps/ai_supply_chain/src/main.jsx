import React from "react";
import { createRoot } from "react-dom/client";
import { Renderer } from "@openuidev/react-lang";
import { library, AS_OF } from "./library.jsx";
import page from "./page.openui.js";
import "./m3.css";

const fmt = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function App() {
  return (
    <>
      <header className="topbar">
        <div className="topbar-in">
          <a className="home" href="/">value47</a><span className="crumb" aria-hidden="true">/</span>
          <span className="crumb" aria-current="page">AI supply chain</span>
        </div>
      </header>
      <main><Renderer response={page} library={library} isStreaming={false} onError={(e) => console.warn(e)} /></main>
      <footer>Research on public sources as of {fmt(AS_OF)}. Shares are estimates from the cited studies. Not investment advice.</footer>
    </>
  );
}
createRoot(document.getElementById("app")).render(<App />);
