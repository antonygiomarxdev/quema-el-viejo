/** Keeps the screen on, so the phone doesn't lock itself while waiting for midnight. Returns how to let it go. */
export function keepAwake() {
  let lock: WakeLockSentinel | undefined;
  let done = false;
  const ask = async () => {
    if (done || document.hidden || !("wakeLock" in navigator)) return;
    try {
      lock = await navigator.wakeLock.request("screen");
      if (done) lock.release();
    } catch {
      // Low battery, or the browser won't: he burns the same
    }
  };
  // The browser lets it go when the page is hidden, so it has to be asked for again
  document.addEventListener("visibilitychange", ask);
  ask();
  return () => {
    done = true;
    document.removeEventListener("visibilitychange", ask);
    lock?.release();
  };
}
