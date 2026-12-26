/* Watches joined into one watch as its colours (same list as MERGED in product.html).
   Links with an old watch id show that colour of the joined watch. */
const MERGED = {
  "watch-51": ["watch-52", "Blue & Red"],
  "watch-47": ["watch-49", "Gold"], "watch-46": ["watch-49", "Silver"], "watch-45": ["watch-49", "Black"],
  "watch-42": ["watch-41", "Black"], "watch-40": ["watch-41", "Rose Gold"],
  "watch-27": ["watch-28", "Black"], "watch-48": ["watch-50", "Black Leather Strap"],
  "watch-35": ["10024", "Colour 1"], "watch-37": ["10024", "Colour 2"], "watch-39": ["10024", "Colour 5"],
  "watch-38": ["10024", "Colour 7"], "watch-36": ["10024", "Colour 8"],
  "watch-30": ["watch-24", "Colour 1"], "watch-29": ["watch-24", "Colour 2"], "watch-32": ["watch-24", "Colour 5"],
  "imorted-watch": ["watch-24", "Colour 5"], "watch-31": ["watch-24", "Colour 6"]
};
module.exports = (id, color) => Object.hasOwn(MERGED, id) ? MERGED[id] : [id, color];
