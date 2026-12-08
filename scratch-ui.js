globalThis.buildGirasolScratch = function(content, definition, {getRevealed, save, report, onProgress}) {
  let pending = false, disposed = false;
  const cards = [];
  const instructions = document.createElement('p');
  instructions.className = 'scratch-instructions';
  instructions.textContent = definition.instructions;
  const progress = document.createElement('p');
  progress.className = 'scratch-progress';
  progress.setAttribute('role', 'status');
  const grid = document.createElement('div');
  grid.className = 'scratch-grid';
  const closing = document.createElement('p');
  closing.className = 'scratch-closing';
  closing.textContent = definition.closing;
  content.append(instructions, progress, grid, closing);

  function sync() {
    if (disposed) return;
    const revealed = getRevealed();
    const count = cards.filter(card => revealed.includes(card.id)).length;
    for (const card of cards) {
      const read = revealed.includes(card.id);
      card.root.classList.toggle('is-revealed', read);
      card.message.setAttribute('aria-hidden', String(!read));
      card.canvas.hidden = read;
      card.button.hidden = read;
      card.button.disabled = pending;
      card.button.setAttribute('aria-expanded', String(read));
      card.saved.hidden = !read;
    }
    progress.textContent = `${count} de ${cards.length} girasoles descubiertos`;
    progress.setAttribute('aria-busy', String(pending));
    closing.hidden = count !== cards.length;
    onProgress(count, cards.length);
  }
  async function reveal(id) {
    if (disposed || pending || getRevealed().includes(id)) return;
    pending = true;
    sync();
    try {
      await save(id);
      if (!disposed) report(getRevealed().length === cards.length ? definition.savedMessage : 'Girasol descubierto y guardado. ♡');
    } catch (error) {
      if (!disposed) report(error.message, true);
    } finally {
      pending = false;
      sync();
    }
  }

  for (const [index, item] of definition.cards.entries()) {
    const root = document.createElement('section');
    root.className = 'scratch-card';
    root.setAttribute('aria-label', `Girasol ${index + 1}`);
    const surface = document.createElement('div');
    surface.className = 'scratch-surface';
    const message = document.createElement('div');
    message.className = 'scratch-message';
    message.id = `scratch-message-${item.id}`;
    const flower = document.createElement('span');
    flower.className = 'scratch-flower';
    flower.textContent = '✿';
    flower.setAttribute('aria-hidden', 'true');
    const title = document.createElement('h3');
    title.textContent = item.title;
    const text = document.createElement('p');
    text.textContent = item.text ?? `Aquí irá el mensaje ${index + 1}.`;
    if (item.text === null) text.className = 'scratch-draft';
    message.append(flower, title, text);
    const canvas = document.createElement('canvas');
    canvas.className = 'scratch-cover';
    canvas.setAttribute('aria-hidden', 'true');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'scratch-reveal';
    button.textContent = 'Descubrir sin raspar';
    button.setAttribute('aria-label', `Descubrir girasol ${index + 1} sin raspar`);
    button.setAttribute('aria-controls', message.id);
    button.addEventListener('click', () => reveal(item.id));
    const saved = document.createElement('span');
    saved.className = 'scratch-saved';
    saved.textContent = '✓ Descubierto';
    surface.append(message, canvas);
    root.append(surface, button, saved);
    grid.append(root);

    const context = canvas.getContext('2d', {willReadFrequently:true});
    const strokes = [];
    let width = 0, height = 0, pointer = null;
    if (!context) surface.classList.add('scratch-no-canvas');
    function erase(from, to) {
      context.save();
      context.globalCompositeOperation = 'destination-out';
      context.lineWidth = 48;
      context.lineCap = 'round';
      context.beginPath();
      context.moveTo(from.x * width, from.y * height);
      context.lineTo(to.x * width, to.y * height);
      context.stroke();
      context.restore();
    }
    function paint() {
      if (disposed || !context || getRevealed().includes(item.id)) return;
      const bounds = surface.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      width = bounds.width;
      height = bounds.height;
      const ratio = Math.min(globalThis.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      const gold = context.createLinearGradient(0, 0, width, height);
      gold.addColorStop(0, '#f1e3ba');
      gold.addColorStop(.5, '#e6cc8b');
      gold.addColorStop(1, '#f4e8c9');
      context.fillStyle = gold;
      context.fillRect(0, 0, width, height);
      context.strokeStyle = '#aa864d66';
      context.lineWidth = 1;
      context.setLineDash([4, 6]);
      context.strokeRect(12, 12, width - 24, height - 24);
      context.setLineDash([]);
      context.textAlign = 'center';
      context.fillStyle = '#af8535';
      context.font = '44px Georgia, serif';
      context.fillText('✿', width / 2, height / 2 - 24);
      context.fillStyle = '#77603a';
      context.font = '600 29px Caveat, cursive';
      context.fillText('Raspa aquí', width / 2, height / 2 + 16);
      context.font = '11px "DM Sans", sans-serif';
      context.fillText(`GIRASOL ${index + 1}`, width / 2, height / 2 + 46);
      for (const stroke of strokes) for (let i = 0; i < stroke.length; i++) erase(stroke[Math.max(0, i - 1)], stroke[i]);
    }
    function position(event) {
      const bounds = canvas.getBoundingClientRect();
      return {x:(event.clientX - bounds.left) / bounds.width, y:(event.clientY - bounds.top) / bounds.height};
    }
    canvas.addEventListener('pointerdown', event => {
      if (!context || disposed || pending || pointer !== null || getRevealed().includes(item.id) || event.button !== 0) return;
      pointer = event.pointerId;
      canvas.setPointerCapture(pointer);
      const point = position(event);
      strokes.push([point]);
      erase(point, point);
    });
    canvas.addEventListener('pointermove', event => {
      if (event.pointerId !== pointer) return;
      const stroke = strokes[strokes.length - 1], point = position(event);
      erase(stroke[stroke.length - 1], point);
      stroke.push(point);
    });
    function stop(event) {
      if (event.pointerId !== pointer) return;
      pointer = null;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      let clear = 0, total = 0;
      for (let i = 3; i < pixels.length; i += 40) { total++; if (pixels[i] < 128) clear++; }
      if (total && clear / total >= .42) reveal(item.id);
    }
    canvas.addEventListener('pointerup', stop);
    canvas.addEventListener('pointercancel', stop);
    cards.push({id:item.id, root, surface, message, canvas, button, saved, paint});
  }
  const observer = new ResizeObserver(entries => {
    for (const entry of entries) cards.find(card => card.surface === entry.target)?.paint();
  });
  for (const card of cards) observer.observe(card.surface);
  document.fonts?.ready.then(() => { if (!disposed) for (const card of cards) card.paint(); });
  sync();
  return () => { disposed = true; observer.disconnect(); };
};
