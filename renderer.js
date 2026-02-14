const form = document.getElementById("query-form");
const input = document.getElementById("sql-input");
const result = document.getElementById("result");

const showResult = (payload) => {
  result.textContent = payload;
};

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const sql = input.value.trim();
  if (!sql) {
    showResult("Please enter a SQL query.");
    return;
  }

  showResult("Running...");
  try {
    const rows = await window.api.query(sql);
    showResult(JSON.stringify(rows, null, 2));
  } catch (error) {
    showResult(`Error: ${error.message}`);
  }
});
