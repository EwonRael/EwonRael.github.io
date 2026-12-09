const logo = document.getElementById("logo")
const title = document.querySelector(".license-title h1")

function centerLogoOnTitle() {
	const titleFontSize = parseFloat(getComputedStyle(title).fontSize)
	const offset = (title.offsetHeight - logo.offsetHeight) / 2 + titleFontSize
	logo.style.setProperty("--logo-title-offset", offset + "px")
}

centerLogoOnTitle()
new ResizeObserver(centerLogoOnTitle).observe(title)

const family = new URLSearchParams(location.search).get("family")
const silFallback = document.getElementById("other-plaintext-license")
if (silFallback && (family === "Hobo" || family === "Tiffany Gothic")) {
	if (family === "Tiffany Gothic") {
		document.getElementById("plaintext-license").href = "tiffany-gothic-plaintext.html"
	}
	silFallback.hidden = true
}
