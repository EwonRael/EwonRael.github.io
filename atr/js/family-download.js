const requestedStyle = new URLSearchParams(location.search).get("style")
const downloadRows = Array.from(document.querySelectorAll("tr[data-style]"))
const selectedStyle = downloadRows.find(row => row.dataset.style === requestedStyle)
const downloadLink = document.getElementById("download-link")

if (selectedStyle) {
	const { fontId, downloadName, downloadFile } = selectedStyle.dataset
	document.getElementById("download-name").textContent = downloadName
	downloadLink.href = "../../downloads/" + downloadFile
	const crumb = document.getElementById("style-crumb")
	const crumbLink = crumb.querySelector("a")
	crumbLink.href = requestedStyle
	crumbLink.textContent = window.ATR_FONTS[fontId].catalogueName
	crumb.hidden = false
	downloadRows.filter(row => row !== selectedStyle).forEach(row => row.remove())
}

if (isPhone()) {
	const copySection = document.createElement("div")
	copySection.className = "phone-download-copy"
	const explanation = document.createElement("p")
	explanation.textContent = "You can also copy/paste the download link if you want to email it to yourself or something. Just don’t share the link with people to get around paying!"
	const copyButton = document.createElement("button")
	copyButton.type = "button"
	copyButton.className = "button-download"
	copyButton.textContent = "Copy link to clipboard"
	const status = document.createElement("div")
	status.setAttribute("role", "status")
	const manualLink = document.createElement("input")
	manualLink.type = "url"
	manualLink.readOnly = true
	manualLink.hidden = true
	manualLink.setAttribute("aria-label", "Download link")
	manualLink.value = location.href
	copyButton.addEventListener("click", async () => {
		try {
			await navigator.clipboard.writeText(location.href)
			status.textContent = "Link copied!"
			manualLink.hidden = true
		} catch {
			status.textContent = "Select and copy the link below."
			manualLink.hidden = false
			manualLink.focus()
			manualLink.select()
		}
	})
	copySection.append(explanation, copyButton, status, manualLink)
	downloadLink.closest("p").after(copySection)
}

const newsletterForm = document.getElementById("newsletter")
const newsletterStatus = document.getElementById("newsletter-status")
const newsletterControls = document.getElementById("newsletter-fields")
const newsletterDescription = newsletterForm.querySelector("h2 + p")
const newsletterEmail = newsletterForm.elements.email
const newsletterInputs = newsletterForm.querySelector(".newsletter-inputs")
const newsletterFirstName = newsletterForm.querySelector(".newsletter-first-name")
newsletterDescription.setAttribute("aria-live", "polite")
const newsletterPopupURL = new URL("../newsletter-popup.html", document.currentScript.src)
let newsletterPopup
let newsletterFields
let newsletterConfirmed = false

function updateNewsletterFirstName() {
	const hasEmailInput = newsletterEmail.value.length > 0
	if (hasEmailInput === newsletterInputs.classList.contains("show-first-name")) return
	newsletterFirstName.inert = !hasEmailInput
	newsletterInputs.classList.toggle("show-first-name", hasEmailInput)
	newsletterInputs.classList.toggle("hide-first-name", !hasEmailInput)
}

function showNewsletterStatus(message) {
	newsletterStatus.textContent = message
	newsletterStatus.hidden = false
	void newsletterStatus.offsetWidth
	newsletterStatus.classList.add("show")
}

newsletterEmail.addEventListener("invalid", event => {
	event.preventDefault()
	newsletterEmail.setAttribute("aria-invalid", "true")
	newsletterEmail.focus()
	showNewsletterStatus("That doesn’t look like a valid email address.")
})

newsletterEmail.addEventListener("input", () => {
	updateNewsletterFirstName()
	if (!newsletterEmail.hasAttribute("aria-invalid")) return
	newsletterEmail.removeAttribute("aria-invalid")
	newsletterStatus.classList.remove("show")
	newsletterStatus.hidden = true
})
newsletterEmail.addEventListener("change", updateNewsletterFirstName)
window.addEventListener("pageshow", updateNewsletterFirstName)
updateNewsletterFirstName()

newsletterForm.addEventListener("submit", event => {
	event.preventDefault()

	if (newsletterConfirmed) return

	if (newsletterPopup && !newsletterPopup.closed) {
		newsletterPopup.focus()
		return
	}

	const { availWidth, availHeight, availLeft = 0, availTop = 0 } = window.screen
	const width = Math.min(460, availWidth)
	const height = Math.min(300, availHeight)
	const left = Math.round(availLeft + (availWidth - width) / 2)
	const top = Math.round(availTop + (availHeight - height) / 2)
	newsletterPopup = window.open(newsletterPopupURL, "_blank", `popup,width=${width},height=${height},left=${left},top=${top}`)
	if (!newsletterPopup) {
		showNewsletterStatus("Allow pop-ups for this site, then click Subscribe again.")
		return
	}
	newsletterStatus.classList.remove("show")
	newsletterStatus.hidden = true

	newsletterFields = {
		email: newsletterEmail.value,
		first_name: newsletterForm.elements.first_name.value.trim(),
		timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "",
		source: location.pathname
	}
	newsletterControls.inert = true
	newsletterControls.classList.add("inactive")

	const popup = newsletterPopup
	const checkClosed = setInterval(() => {
		if (!popup.closed) return
		clearInterval(checkClosed)
		if (newsletterPopup !== popup) return
		newsletterPopup = null
		newsletterFields = null
		if (newsletterConfirmed) return
		newsletterControls.inert = false
		newsletterControls.classList.remove("inactive")
	}, 300)
})

window.addEventListener("message", event => {
	if (!newsletterPopup || event.origin !== location.origin || event.source !== newsletterPopup) return
	if (event.data?.type === "atr-newsletter-subscribed") {
		newsletterConfirmed = true
		newsletterDescription.textContent = "Thank you for subscribing to the ATR newsletter!"
		return
	}

	if (event.data?.type !== "atr-newsletter-ready" || !newsletterFields) return

	newsletterPopup.postMessage({
		type: "atr-newsletter-submit",
		action: newsletterForm.action,
		fields: newsletterFields
	}, location.origin)
	newsletterFields = null
})

downloadLink.click()
countDownload((selectedStyle ? [selectedStyle] : downloadRows).map(row => row.dataset.fontId))
