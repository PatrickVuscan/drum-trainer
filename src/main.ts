import { createLogger } from "./lib/logger.ts";
import "./style.css";
import { startApp } from "./app/startApp.ts";

const app = startApp();

if (import.meta.env.PROD) {
  void import("@vercel/analytics")
    .then(({ inject }) => inject())
    .catch((error: unknown) =>
      createLogger("main.ts").error("Analytics unavailable", error),
    );
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => app.dispose());
}
