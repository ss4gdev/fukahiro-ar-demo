// Run from the session's existing watchdog, independently of video callbacks.
// A static table still delivers video frames. No image comparisons are needed.
export function createFrameMonitor(startedAt) {
    let lastFrame = startedAt;
    let lastPoll = startedAt;
    let rearmed = false;
    function received(now) {
        lastFrame = now;
        rearmed = false;
    }
    function poll(now) {
        // Timers are also paused in the background or during a long main-thread
        // job. Give the browser a chance to deliver its pending frame first.
        if (now - lastPoll > 1200) received(now);
        lastPoll = now;
        const quiet = now - lastFrame;
        if (quiet >= 3000) return 'reconnect';
        if (quiet < 1400 || rearmed) return null;
        rearmed = true;
        return 'rearm';
    }
    return {received, poll};
}
