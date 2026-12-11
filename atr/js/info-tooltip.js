const infoBox = document.getElementById("infoBox")
const tooltipTrigger = document.querySelector("[data-local-tooltip]") || document

tooltipTrigger.addEventListener("mousemove", event => {
	infoBox.style.top = (event.clientY + 20) + "px"
	infoBox.style.left = (event.clientX + 10) + "px"
})

document.querySelectorAll("[data-info], [data-info-template]").forEach(trigger => {
	trigger.addEventListener("mouseenter", () => {
		if (trigger.dataset.infoTemplate) {
			const template = document.getElementById(trigger.dataset.infoTemplate)
			document.getElementById("info-text").replaceChildren(template.content.cloneNode(true))
		} else if (document.getElementById("info-text")) {
			document.getElementById("info-text").textContent = "Return to home page."
		}
		infoBox.style.display = "block"
	})
	trigger.addEventListener("mouseleave", () => {
		infoBox.style.display = "none"
	})
})
