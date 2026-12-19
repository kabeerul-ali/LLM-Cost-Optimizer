import { createRoot } from "react-dom/client";
import Home from "./Home";
import Report from "./Report";
import "./styles.css";

const reportMatch = window.location.pathname.match(/^\/report\/([^/]+)\/?$/);
const root = document.getElementById("root");
if (!root) throw new Error("Missing page root");
createRoot(root).render(reportMatch ? <Report id={reportMatch[1]} /> : <Home />);
