import { createApp } from "./app.js";

const PORT = Number(process.env["PORT"] ?? 3000);

const app = createApp().listen(PORT);

console.log(`🚀 Gajikemana API running at http://localhost:${PORT}`);

export type App = typeof app;
