globalThis.buildGirasolPuzzle = function(content, definition, {getState, save, report, onProgress}) {
  let selected = null, pending = false, disposed = false, drag = null, suppressClickUntil = 0;
  const pieces = [], size = definition.size;
  const imageURL = new URL(definition.image.src, document.baseURI).href;
  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function photo() {
    const image = document.createElement('img');
    image.src = imageURL;
    image.alt = definition.image.alt;
    image.width = definition.image.width;
    image.height = definition.image.height;
    return image;
  }
  const instructions = element('p', definition.instructions, 'puzzle-instructions');
  const progress = element('p', '', 'puzzle-progress');
  progress.setAttribute('role', 'status');
  const board = element('div', '', 'puzzle-board');
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', 'Rompecabezas de nueve piezas');
  const completedPhoto = element('figure', '', 'puzzle-photo');
  completedPhoto.append(photo());
  const reward = element('section', '', 'puzzle-reward');
  reward.append(element('h3', definition.solvedTitle), element('p', definition.solvedMessage));
  const hint = element('details', '', 'puzzle-hint');
  hint.append(element('summary', 'Ver la foto de referencia'), photo());
  const shuffle = element('button', 'Volver a mezclar', 'puzzle-shuffle');
  shuffle.type = 'button';
  shuffle.addEventListener('click', () => persist({puzzleShuffle:true}));
  content.append(instructions, progress, board, completedPhoto, reward, hint, shuffle);

  function render() {
    if (disposed) return;
    const state = getState(), order = state.puzzleOrder;
    const correct = order.filter((piece, index) => piece === index).length;
    board.hidden = state.puzzleSolved;
    completedPhoto.hidden = !state.puzzleSolved;
    reward.hidden = !state.puzzleSolved;
    hint.hidden = state.puzzleSolved;
    instructions.hidden = state.puzzleSolved;
    shuffle.disabled = pending;
    shuffle.textContent = state.puzzleSolved ? 'Volver a armar' : 'Volver a mezclar';
    progress.textContent = `${correct} de ${order.length} piezas en su lugar · ${state.puzzleMoves} ${state.puzzleMoves === 1 ? 'movimiento' : 'movimientos'}`;
    progress.setAttribute('aria-busy', String(pending));
    for (const [slot, button] of pieces.entries()) {
      const piece = order[slot];
      button.style.backgroundImage = `url("${imageURL}")`;
      button.style.backgroundSize = `${size * 100}% ${size * 100}%`;
      button.style.backgroundPosition = `${piece % size / (size - 1) * 100}% ${Math.floor(piece / size) / (size - 1) * 100}%`;
      button.disabled = pending || state.puzzleSolved;
      button.classList.toggle('is-selected', selected === slot);
      button.setAttribute('aria-pressed', String(selected === slot));
      button.setAttribute('aria-label', `Pieza ${piece + 1}, casilla ${slot + 1}${piece === slot ? ', en su lugar' : ''}`);
    }
    onProgress(state.puzzleSolved);
  }
  async function persist(variables, focusSlot) {
    if (pending || disposed) return;
    pending = true;
    selected = null;
    render();
    try {
      await save(variables);
      if (!disposed) report(getState().puzzleSolved ? definition.savedMessage : 'Tu avance quedó guardado. ♡');
    } catch (error) {
      if (!disposed) report(error.message, true);
    } finally {
      pending = false;
      render();
      if (!disposed && focusSlot !== undefined && !getState().puzzleSolved) pieces[focusSlot].focus({preventScroll:true});
    }
  }
  function swap(from, to) {
    if (from === to || pending || disposed || getState().puzzleSolved) return;
    const order = [...getState().puzzleOrder];
    [order[from], order[to]] = [order[to], order[from]];
    persist({puzzleOrder:order}, to);
  }
  function choose(slot) {
    if (pending || getState().puzzleSolved || performance.now() < suppressClickUntil) return;
    if (selected === null) { selected = slot; render(); }
    else if (selected === slot) { selected = null; render(); }
    else swap(selected, slot);
  }
  function clearDrag() {
    if (drag && pieces[drag.from].hasPointerCapture(drag.pointerId)) pieces[drag.from].releasePointerCapture(drag.pointerId);
    drag = null;
    for (const piece of pieces) { piece.classList.remove('is-dragging'); piece.classList.remove('is-drop-target'); }
  }
  for (let slot = 0; slot < size * size; slot++) {
    const button = element('button', '', 'puzzle-piece');
    button.type = 'button';
    button.dataset.slot = slot;
    button.addEventListener('click', () => choose(slot));
    button.addEventListener('pointerdown', event => {
      if (pending || drag || getState().puzzleSolved || event.button !== 0) return;
      drag = {from:slot, pointerId:event.pointerId, x:event.clientX, y:event.clientY, moved:false, target:null};
      button.setPointerCapture(event.pointerId);
    });
    button.addEventListener('pointermove', event => {
      if (!drag || drag.pointerId !== event.pointerId) return;
      if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 8 && !drag.moved) return;
      drag.moved = true;
      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('.puzzle-piece');
      drag.target = target && board.contains(target) ? Number(target.dataset.slot) : null;
      for (const [index, piece] of pieces.entries()) {
        piece.classList.toggle('is-dragging', index === drag.from);
        piece.classList.toggle('is-drop-target', index === drag.target && index !== drag.from);
      }
    });
    button.addEventListener('pointerup', event => {
      if (!drag || drag.pointerId !== event.pointerId) return;
      const {from, target, moved} = drag;
      clearDrag();
      if (moved) {
        suppressClickUntil = performance.now() + 250;
        if (target !== null) swap(from, target);
      }
    });
    button.addEventListener('pointercancel', clearDrag);
    pieces.push(button);
    board.append(button);
  }
  render();
  return () => { disposed = true; clearDrag(); };
};
