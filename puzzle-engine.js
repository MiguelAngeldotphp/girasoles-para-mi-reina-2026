globalThis.GirasolPuzzle = (() => {
  function validOrder(size, order) {
    const total = size * size;
    return Array.isArray(order) && order.length === total && new Set(order).size === total &&
      order.every(piece => Number.isInteger(piece) && piece >= 0 && piece < total);
  }
  function isSolved(order) { return order.every((piece, index) => piece === index); }
  function shuffle(size, random = Math.random) {
    const order = Array.from({length:size * size}, (_, index) => index);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    if (isSolved(order)) [order[0], order[1]] = [order[1], order[0]];
    return order;
  }
  function isSwap(previous, next) {
    const changed = previous.map((piece, index) => piece === next[index] ? -1 : index).filter(index => index !== -1);
    return changed.length === 2 && previous[changed[0]] === next[changed[1]] && previous[changed[1]] === next[changed[0]];
  }
  return Object.freeze({validOrder, isSolved, shuffle, isSwap});
})();
