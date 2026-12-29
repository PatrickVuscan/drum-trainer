import { inject } from "@vercel/analytics";
import "./style.css";
import { startApp } from "./app/startApp.ts";

const app = startApp();

if (import.meta.env.PROD) {
  inject();
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => app.dispose());
}
