import "./style.css";
import { startApp } from "./app/startApp";

const app = startApp();

if (import.meta.hot) {
  import.meta.hot.dispose(() => app.dispose());
}
