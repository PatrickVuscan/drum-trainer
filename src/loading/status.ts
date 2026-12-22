import "./status.css";
type LoadingState = "loading" | "ready" | "error";

export function showLoadingStatus(
  element: HTMLElement,
  state: LoadingState,
  message: string,
): void {
  element.classList.add("loading-status");
  element.dataset.state = state;
  element.textContent = message;
}
