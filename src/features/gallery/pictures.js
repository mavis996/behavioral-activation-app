/* ---------- Pixel artworks (12×12) ----------
   Built-in pictures, one letter per pixel, mapped to COLORS.
   An artwork is { key, placed: Set of filled cell indexes } or, for a photo, { key: "custom", custom: { name, n, colors } }. */
const COLORS = { a:"#bcd7d2", b:"#e8c46e", c:"#93b47d", d:"#5f8a5a", e:"#9b7653", f:"#d99a8b", g:"#7ea56b", h:"#f1e5cc", k:"#3f3730", o:"#d6975a", p:"#d08b84", w:"#f8f2e6", y:"#ecd27d" };
const PICTURES = {
  garden: { name: "Little garden", rows: [
    "aaaaabbaaaaa","aaaaabbaaaaa","aafaaaaaaafa","afyfaaaaafyf","aagaaafaaaga","aagaafyfaaga",
    "agggaafaaggg","aagaaagaaaga","gggggggggggg","gdgdgdgdgdgd","eeeeeeeeeeee","eeeeeheeeeee"] },
  hills: { name: "Quiet hills", rows: [
    "aaaaaaaaaaaa","aaaaaaaabbaa","aaaaaaabbbba","aaaaaaabbbba","aaaaaaaabbaa","aaaaccaaaaaa",
    "aaacccccaaaa","acccccccccaa","ccccdddccccc","cddddddddccc","ddddeedddddd","ddddeeeedddd"] },
  cat: { name: "Sleepy cat", rows: [
    "hhhhhhhhhhhh","hhohhhhhhohh","hhoohhhhoohh","hhoooooooohh","hhokooookohh","hhoooppooohh",
    "hhhoooooohhh","hhoooooooohh","hoooowwooooh","hoooowwooooh","hooooooooooh","gggggggggggg"] },
};
const artN = a => a.custom ? a.custom.n : 12;
const artName = a => a.custom ? a.custom.name : PICTURES[a.key].name;
const cellColor = (a, i) => a.custom ? a.custom.colors[i] : COLORS[PICTURES[a.key].rows[Math.floor(i / 12)][i % 12]];
