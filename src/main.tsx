import { render } from "preact";
import { registerSW } from "virtual:pwa-register";
import { App } from "./App";
import "./styles.css";

render(<App />, document.getElementById("app")!);

// New versions install in the background and take over on the next open.
registerSW({ immediate: true });
