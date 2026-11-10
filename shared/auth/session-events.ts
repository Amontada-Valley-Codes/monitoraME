export const SESSION_CHANGED_EVENT = 'analytics:session-changed';

export function notifySessionChanged() {
  window.dispatchEvent(new Event(SESSION_CHANGED_EVENT));
  try {
    localStorage.setItem(SESSION_CHANGED_EVENT, String(Date.now()));
    const channel = new BroadcastChannel('analytics-auth');
    channel.postMessage({ type: 'session-changed' });
    channel.close();
  } catch {
    // O evento local ainda atualiza esta aba.
  }
}
