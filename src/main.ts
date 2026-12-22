import "./style.css";
import { startApp } from "./app/startApp.ts";

const app = startApp();

if (import.meta.hot) {
  import.meta.hot.dispose(() => app.dispose());
}
