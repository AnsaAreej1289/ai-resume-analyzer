const pdf = require("pdf-parse");

module.exports = async function extractText(buffer) {
  const data = await pdf(buffer);
  return data.text.trim();
};