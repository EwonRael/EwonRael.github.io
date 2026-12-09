document.getElementById("public-domain-year").textContent = new Date().getFullYear() - 95

const matrix = document.querySelector(".matrix-table")
function clearColumnHighlight() {
	matrix.querySelectorAll(".col-hover").forEach(cell => cell.classList.remove("col-hover"))
}

matrix.addEventListener("mouseover", event => {
	const cell = event.target.closest("td, th")
	clearColumnHighlight()
	if (cell && cell.cellIndex !== 0) {
		Array.from(matrix.rows).forEach(row => row.children[cell.cellIndex]?.classList.add("col-hover"))
	}
})
matrix.addEventListener("mouseleave", clearColumnHighlight)
