const shuffled = pangrams.slice().sort(() => Math.random() - 0.5)
document.querySelectorAll(".style-sample").forEach((sample, i) => {
	sample.textContent = shuffled[i % shuffled.length] + ". You can edit this text."
	sample.addEventListener("keydown", e => {
		if (e.key === "Enter") e.preventDefault()
	})
	sample.addEventListener("paste", e => {
		e.preventDefault()
		document.execCommand("insertText", false, e.clipboardData.getData("text/plain").replace(/\s+/g, " "))
	})
})
