globalThis.buildGirasolLunares = function(content, definition) {
  let disposed = false, selected;
  function element(tag,text,className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  const scene = element('div','','lunares-scene');
  const picture = document.createElement('img');
  picture.src = definition.image.src;
  picture.alt = definition.image.alt;
  picture.width = definition.image.width;
  picture.height = definition.image.height;
  scene.append(picture);
  const points = [];
  const note = element('section','','lunares-note');
  note.id = 'lunares-message';
  note.setAttribute('aria-live','polite');
  note.hidden = true;
  const heading = element('h3');
  const message = element('p');
  const close = element('button','×','lunares-note-close');
  close.type = 'button';
  close.setAttribute('aria-label','Cerrar mensaje');
  close.addEventListener('click',() => {
    note.hidden = true;
    for (const button of points) button.setAttribute('aria-expanded','false');
    selected?.focus({preventScroll:true});
  });
  note.append(close,heading,message);
  for (const point of definition.points) {
    const button = element('button','','lunares-point');
    button.type = 'button';
    button.style.left = `${point.x}%`;
    button.style.top = `${point.y}%`;
    button.style.animationDelay = `${points.length * .65}s`;
    button.setAttribute('aria-label',`Abrir ${point.label.toLowerCase()}`);
    button.setAttribute('aria-controls',note.id);
    button.setAttribute('aria-expanded','false');
    button.append(element('span','✦'));
    button.addEventListener('click',() => {
      if (disposed) return;
      selected = button;
      for (const other of points) other.setAttribute('aria-expanded',String(other === button));
      heading.textContent = point.label;
      const ready = typeof point.message === 'string' && point.message.trim();
      message.textContent = ready ? point.message : definition.pendingLabel;
      note.classList.toggle('is-pending',!ready);
      note.hidden = false;
    });
    points.push(button);
    scene.append(button);
  }
  const hint = element('p',definition.hint,'lunares-hint');
  const music = element('section','','lunares-music');
  const disc = element('span','♫','lunares-disc');
  disc.setAttribute('aria-hidden','true');
  const songInfo = element('div','','lunares-song-info');
  songInfo.append(element('h3',definition.song.title),element('p',definition.song.artist));
  const play = element('a','Escuchar en YouTube','lunares-play');
  play.href = definition.song.url;
  play.target = '_blank';
  play.rel = 'noopener noreferrer';
  play.setAttribute('aria-label','Escuchar Lunares en YouTube (abre otra pestaña)');
  music.append(disc,songInfo,play);
  content.append(scene,hint,note,music);
  return {dispose:() => { disposed = true; }};
};
