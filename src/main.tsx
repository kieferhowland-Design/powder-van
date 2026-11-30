import { render } from "preact";
import { registerSW } from "virtual:pwa-register";
import { App } from "./App";
import { playSplash } from "./lib/splash";
import "./styles.css";

render(<App />, document.getElementById("app")!);
playSplash();

// New versions install in the background and take over on the next open.
registerSW({ immediate: true });
