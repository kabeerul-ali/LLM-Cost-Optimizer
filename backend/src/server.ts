import "dotenv/config";
import { makeApp } from "./app";

if (process.argv.includes("--production")) process.env.NODE_ENV = "production";
const port = Number(process.env.PORT || 5000);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
const serveFrontend = process.argv.includes("--serve-frontend");
makeApp({ serveFrontend }).listen(port, () => console.log(`Meterwise ${serveFrontend ? "app + API" : "API"} listening on port ${port}`));
