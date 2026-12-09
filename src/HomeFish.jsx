import React from "react";
import { createRoot } from "react-dom/client";
import Fish from "./Fish.jsx";
import "./home-fish.css";

createRoot(document.getElementById("root")).render(<Fish paused={false} />);
