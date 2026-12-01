globalThis.buildGirasolMystery = function(content, definition, {getState, save, report, close}) {
  const engine = globalThis.GirasolMystery;
  let active = definition.suspects[0].id, pending = false;
  const keep = document.querySelector('#keep');
  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  async function persist(variables, focusCell) {
    if (pending) return;
    pending = true;
    render();
    try {
      await save(variables);
      if (variables.mysteryCheck && !getState().mysterySolved && !getState().mysteryExhausted) {
        report('Hay alguna pista que todavía no encaja, detective. Revisa las filas, columnas y lugares antes de volver a comprobar. 😏', true);
      }
    }
    catch (error) { report(error.message, true); }
    finally {
      pending = false;
      render();
      if (focusCell !== undefined) content.querySelector(`[data-cell="${focusCell}"]`)?.focus({preventScroll:true});
    }
  }
  function render() {
    const state = getState(), positions = state.mysteryPositions ?? {}, solved = state.mysterySolved;
    const remaining = Math.max(0, definition.maxAttempts - (state.mysteryAttempts ?? 0));
    const exhausted = !solved && remaining === 0, finished = solved || exhausted;
    const rulesOpen = content.querySelector('.mystery-rules')?.open ?? true;
    content.replaceChildren();
    keep.disabled = pending;
    keep.textContent = finished ? 'Volver al jardín ♡' : definition.buttonLabel;
    content.append(element('p', definition.evidence, 'mystery-evidence'));
    const attempts = element('p', solved ? `Caso resuelto · ${state.mysteryAttempts ?? 0} de ${definition.maxAttempts} intentos usados` : `${remaining} de ${definition.maxAttempts} oportunidades disponibles`, 'mystery-attempts');
    attempts.setAttribute('role', 'status');
    content.append(attempts);
    const rules = element('details', '', 'mystery-rules');
    rules.open = rulesOpen;
    rules.append(element('summary', 'Cómo se juega'));
    const list = element('ul');
    for (const rule of definition.rules) list.append(element('li', rule));
    rules.append(list);
    content.append(rules);
    const palette = element('div', '', 'mystery-suspects');
    palette.setAttribute('role', 'group');
    palette.setAttribute('aria-label', 'Elige un sospechoso');
    for (const person of definition.suspects) {
      const button = element('button', '', 'mystery-person');
      button.type = 'button';
      button.setAttribute('aria-label', `Seleccionar a ${person.name}`);
      button.setAttribute('aria-pressed', String(active === person.id));
      button.disabled = pending || finished;
      const icon = element('span', person.icon);
      icon.setAttribute('aria-hidden', 'true');
      button.append(icon, element('span', person.short), element('small', person.id in positions ? 'en el tablero' : 'por colocar'));
      button.addEventListener('click', () => {
        active = person.id;
        render();
        content.querySelector(`button[aria-label="Seleccionar a ${person.name}"]`)?.focus({preventScroll:true});
      });
      palette.append(button);
    }
    content.append(palette);
    const instructions = element('p', solved ? 'Cada pista encaja. Tu girasol ya tiene explicación. 🌻' : exhausted ? 'Los tres intentos quedaron guardados. El tablero ya está cerrado.' : definition.instructions, 'mystery-instructions');
    content.append(instructions);
    const layout = element('div', '', 'mystery-layout');
    const map = element('section');
    map.setAttribute('aria-label', 'Mapa de reinos y escuadrones');
    const board = element('div', '', 'mystery-board');
    board.setAttribute('role', 'group');
    board.setAttribute('aria-label', 'Tablero de cuatro filas y cuatro columnas');
    board.append(element('span'));
    for (const letter of ['A', 'B', 'C', 'D']) board.append(element('span', letter, 'mystery-coordinate'));
    for (let row = 0; row < definition.size; row++) {
      board.append(element('span', String(row + 1), 'mystery-coordinate'));
      for (let column = 0; column < definition.size; column++) {
        const cell = row * definition.size + column;
        const room = definition.rooms.find(room => room.id === engine.room(definition, cell));
        const person = definition.suspects.find(person => positions[person.id] === cell);
        const coordinate = `${String.fromCharCode(65 + column)}${row + 1}`;
        const button = element('button', '', `mystery-cell room-${room.color}`);
        button.type = 'button';
        button.dataset.cell = cell;
        button.disabled = pending || finished;
        button.setAttribute('aria-label', `${coordinate}, ${room.name}, ${person ? person.name : 'vacía'}`);
        button.append(element('span', person ? person.icon : '·', 'mystery-token'));
        if (person) button.append(element('small', person.short));
        button.addEventListener('click', () => {
          if (pending || getState().mysterySolved || (getState().mysteryAttempts ?? 0) >= definition.maxAttempts) return;
          const next = {...getState().mysteryPositions};
          const remove = next[active] === cell;
          for (const id of Object.keys(next)) if (next[id] === cell || id === active) delete next[id];
          if (!remove) next[active] = cell;
          report('');
          persist({mysteryPositions:next}, cell);
        });
        board.append(button);
      }
    }
    const legend = element('div', '', 'mystery-legend');
    for (const room of definition.rooms) legend.append(element('span', room.name, `room-${room.color}`));
    map.append(board, legend);
    const clues = element('section', '', 'mystery-clues');
    clues.append(element('h3', 'Las cinco pistas'));
    const clueList = element('ol');
    for (const clue of definition.clues) clueList.append(element('li', clue.text));
    clues.append(clueList);
    layout.append(map, clues);
    content.append(layout);
    if (finished) {
      const reward = element('section', '', 'mystery-reward');
      reward.setAttribute('role', 'status');
      reward.append(element('span', solved ? '🔎 🌻' : '🍀'), element('h3', solved ? definition.solvedTitle : definition.exhaustedTitle), element('p', solved ? definition.solvedMessage : definition.exhaustedMessage));
      content.append(reward);
    } else {
      const reset = element('button', 'Limpiar tablero (conserva los intentos usados)', 'mystery-reset');
      reset.type = 'button';
      reset.disabled = pending || Object.keys(positions).length === 0;
      reset.addEventListener('click', () => { report(''); persist({mysteryPositions:{}}); });
      content.append(reset);
    }
  }
  render();
  return async () => {
    if (pending) return;
    const state = getState();
    if (state.mysterySolved || (state.mysteryAttempts ?? 0) >= definition.maxAttempts) { close(); return; }
    const complete = Object.keys(state.mysteryPositions ?? {}).length === definition.suspects.length;
    if (!complete) { report('Aún faltan sospechosos por colocar, detective Reina. Esto no gasta una oportunidad. 🔎', true); return; }
    report('');
    await persist({mysteryCheck:true});
  };
};
