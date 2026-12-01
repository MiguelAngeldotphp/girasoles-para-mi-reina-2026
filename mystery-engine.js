globalThis.GirasolMystery = (() => {
  const row = (cell, size) => Math.floor(cell / size);
  const column = (cell, size) => cell % size;
  function room(definition, cell) {
    return definition.rooms[(row(cell, definition.size) < 2 ? 0 : 2) + (column(cell, definition.size) < 2 ? 0 : 1)].id;
  }
  function validPositions(definition, positions) {
    if (!positions || Array.isArray(positions) || typeof positions !== 'object') return false;
    const ids = definition.suspects.map(person => person.id);
    const cells = Object.values(positions);
    return Object.keys(positions).every(id => ids.includes(id)) &&
      cells.every(cell => Number.isInteger(cell) && cell >= 0 && cell < definition.size ** 2) && new Set(cells).size === cells.length;
  }
  function geometry(definition, positions) {
    const cells = Object.values(positions), size = definition.size;
    return new Set(cells.map(cell => row(cell, size))).size === cells.length &&
      new Set(cells.map(cell => column(cell, size))).size === cells.length &&
      new Set(cells.map(cell => room(definition, cell))).size === cells.length;
  }
  function isSolution(definition, positions) {
    if (!validPositions(definition, positions) || Object.keys(positions).length !== definition.suspects.length || !geometry(definition, positions)) return false;
    const size = definition.size;
    return definition.clues.every(clue => {
      const cell = positions[clue.person], other = positions[clue.other];
      switch (clue.type) {
        case 'row': return row(cell, size) === clue.value;
        case 'room': return room(definition, cell) === clue.value;
        case 'last-row-not-edge-column': return row(cell, size) === size - 1 && column(cell, size) !== 0 && column(cell, size) !== size - 1;
        case 'column-offset': return column(cell, size) === column(other, size) + clue.value;
        case 'row-offset': return row(cell, size) === row(other, size) + clue.value;
        default: return false;
      }
    });
  }
  function solve(definition) {
    const solutions = [], positions = {};
    function visit(index) {
      if (index === definition.suspects.length) { if (isSolution(definition, positions)) solutions.push({...positions}); return; }
      const id = definition.suspects[index].id;
      for (let cell = 0; cell < definition.size ** 2; cell++) {
        positions[id] = cell;
        if (geometry(definition, positions)) visit(index + 1);
      }
      delete positions[id];
    }
    visit(0);
    return solutions;
  }
  return Object.freeze({room, validPositions, isSolution, solve});
})();
