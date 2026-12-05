// The courier's log: deliveries, decays, slingshots and warnings.
export function createLog() {
  return { entries: [] };
}

export function addLog(log, text, kind, time) {
  log.entries.unshift({ text, kind: kind || 'info', time });
  if (log.entries.length > 7) log.entries.pop();
}

export function logKindColor(kind) {
  if (kind === 'find') return '#ffd75e';
  if (kind === 'warn') return '#ff7a6e';
  if (kind === 'good') return '#7ee0c8';
  return '#9fb8d8';
}
