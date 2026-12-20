globalThis.createGirasolBrowserStore = function({storage, key, loadInitial, loadContent, now = () => new Date(), lock = task => task()}) {
  let queue = Promise.resolve();
  function fail(message, code, dayStatus) {
    const error = new Error(message);
    Object.assign(error, {code, dayStatus});
    throw error;
  }
  async function read() {
    const saved = storage.getItem(key);
    const state = saved === null ? await loadInitial() : JSON.parse(saved);
    if (state.calendarYear !== globalThis.CalendarSchedule.year || Object.keys(state.days ?? {}).length !== 24) {
      throw new Error('No pudimos leer tu progreso. Conserva este navegador e inténtalo de nuevo.');
    }
    return structuredClone(state);
  }
  return {
    request(url, options = {}) {
      const operation = queue.then(() => lock(async () => {
        const instant = now(), state = await read();
        if (url === '/api/state') return {state,serverTime:instant.toISOString()};
        const match = /^\/api\/days\/(\d+)$/.exec(url);
        if (!match || options.method !== 'PATCH') fail('Petición inválida.');
        const day = Number(match[1]), patch = JSON.parse(options.body);
        if (day < 1 || day > 24) fail('Día inválido.');
        const variables = patch?.variables;
        if (!patch || Array.isArray(patch) || typeof patch !== 'object' ||
          Object.keys(patch).some(key => !['opened','variables'].includes(key)) ||
          ('opened' in patch && patch.opened !== true) ||
          (variables !== undefined && (!variables || Array.isArray(variables) || typeof variables !== 'object' ||
            Object.keys(variables).some(key => ['__proto__','constructor','prototype','memoryAnsweredAt','datePlannedAt','quizCompletedAt','quizWager','mysterySolved','mysteryCulprit','mysterySolvedAt','mysteryAttempts','mysteryExhausted','puzzleMoves','puzzleSolved','puzzleSolvedAt','phraseRankingSaved','phraseRankingSavedAt','storyFavorite','storyGeneratedAt','questionVoucherSaved','questionVoucherSavedAt','dogChatCompleted','dogChatCompletedAt'].includes(key))))) fail('Estado inválido.');
        const dayStatus = globalThis.CalendarSchedule.status(day, instant);
        if (dayStatus === 'future') fail('Esta sorpresa todavía no se puede abrir', undefined, dayStatus);
        const next = await globalThis.GirasolState.update(state, day, patch, instant, loadContent);
        try { storage.setItem(key, JSON.stringify(next)); }
        catch { fail('No pudimos guardar el progreso. Permite el almacenamiento de este sitio y vuelve a intentarlo.'); }
        return {state:next,serverTime:instant.toISOString()};
      }));
      queue = operation.catch(() => {});
      return operation;
    }
  };
};
if (globalThis.GirasolDeployment?.storage === 'browser') {
  const json = async path => {
    const response = await fetch(new URL(path, document.baseURI), {cache:'no-store'});
    if (!response.ok) throw new Error('No pudimos cargar tu jardín. Revisa tu conexión e inténtalo de nuevo.');
    return response.json();
  };
  const key = globalThis.GirasolDeployment.storageKey;
  // Web Locks serializes updates between tabs as well as within this page.
  globalThis.GirasolBrowserStore = globalThis.createGirasolBrowserStore({
    storage:{getItem:key => localStorage.getItem(key), setItem:(key,value) => localStorage.setItem(key,value)}, key,
    loadInitial:() => json('gifts.initial.json'),
    loadContent:day => json(`content/day-${String(day).padStart(2,'0')}.json`),
    lock:task => navigator.locks ? navigator.locks.request(key, task) : task()
  });
}
