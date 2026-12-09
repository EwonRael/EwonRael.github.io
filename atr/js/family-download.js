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
	copyButton.className = "download-button"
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

document.getElementById("newsletter").addEventListener("submit", event => event.preventDefault())
downloadLink.click()
countDownload((selectedStyle ? [selectedStyle] : downloadRows).map(row => row.dataset.fontId))
