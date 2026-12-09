import { APP_URL } from "./urls";

// The dev server compiles a page on its first request. Doing that here keeps
// the wait out of the tests' timeouts.
export default async function warmUp() {
  for (const path of ["/auth", "/forgot-password", "/reset-password", "/app"]) {
    const res = await fetch(APP_URL + path);
    if (!res.ok) throw new Error(`${path} answered ${res.status}`);
  }
}
