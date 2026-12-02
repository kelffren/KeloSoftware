/** Keeps the IPTV <video> paused while another source (YouTube) is on screen, without ever removing the node.
    Pausing is not enough on its own: a pause that lands while play() is still pending rejects that promise, and the engine's
    own fallback then calls play() again (muted). So while suspended the engine must not retry, and any 'play'/'playing'
    event pauses the node again. Playback resumes on release only if it was running (or starting) when suspended. */
export function createPicturePause() {
  let suspended = false;
  let resume = false;
  let savedMuted = false;
  return {
    get suspended() { return suspended; },
    /** Pause and silence the node. Remembers whether it was playing or about to play. */
    suspend(node) {
      if (suspended) return;
      suspended = true;
      if (!node) return;
      resume = !node.paused;
      savedMuted = node.muted;
      node.muted = true;
      node.pause();
    },
    /** Call from the node's 'play' and 'playing' events. Pauses it again while suspended. */
    guard(node) {
      if (!suspended || !node) return false;
      if (!node.paused) { resume = true; node.muted = true; node.pause(); }
      return true;
    },
    /** A new source was started while suspended: it should play once the IPTV tab is back. */
    wantResume() { if (suspended) resume = true; },
    /** Leave the suspended state. Plays again only if it was playing before, and gives the sound back. */
    release(node) {
      if (!suspended) return false;
      suspended = false;
      const again = resume;
      resume = false;
      if (!node) return false;
      node.muted = savedMuted;
      if (!again || !node.getAttribute("src")) return false;
      void Promise.resolve(node.play()).catch(() => { node.muted = true; return Promise.resolve(node.play()).catch(() => undefined); });
      return true;
    },
    reset() { suspended = false; resume = false; },
  };
}
