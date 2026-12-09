fetch("../../specimen-lines.json").then(r => r.json()).then(async lines => {
	const container = document.getElementById("series-waterfalls")
	const styles = document.getElementById("series-info").dataset.fonts.split(",").map(key => ({
		key,
		...window.ATR_FONTS[key]
	}))
	await Promise.all(styles.map(style =>
		document.fonts.load(`${style.weight} 96px "${style.menuFamily}"`)
	))
	styles.forEach((style, index) => {
		const sizes = Object.keys(lines[style.key]).sort((a, b) => b - a)
		sizes.forEach((size, i) => {
			const label = document.createElement("div")
			label.className = "waterfall-label"
			if (i === 0) {
				if (index > 0) label.classList.add("style-start")
				const name = document.createElement("span")
				name.className = "waterfall-name"
				name.textContent = style.webName || style.catalogueName
				label.append(name)
			}
			const pt = document.createElement("span")
			pt.className = "waterfall-points"
			pt.textContent = Math.round(size * 0.75) + " pt"
			label.append(pt)
			const row = document.createElement("div")
			row.labelEl = pt
			row.className = "waterfall-line"
			const family = style.family.toLowerCase().replaceAll(" ", "-")
			row.classList.add(`FF-${family}-${style.style.toLowerCase()}`)
			row.contentEditable = "true"
			row.dataset.size = size
			const options = lines[style.key][size]
			row.textContent = options[Math.floor(Math.random() * options.length)]
			row.addEventListener("keydown", e => {
				if (e.key === "Enter") e.preventDefault()
			})
			row.addEventListener("paste", e => {
				e.preventDefault()
				document.execCommand("insertText", false, e.clipboardData.getData("text/plain").replace(/\s+/g, " "))
			})
			container.append(label, row)
		})
	})
	function fit() {
		container.querySelectorAll(".waterfall-line").forEach(row => {
			const size = Number(row.dataset.size)
			const available = container.clientWidth
			if (available <= 0) return
			row.style.letterSpacing = "0px"
			row.style.fontSize = (size * available / 296) + "px"
			const range = document.createRange()
			range.selectNodeContents(row)
			let width = range.getBoundingClientRect().width
			if (width > available) {
				row.style.fontSize = (parseFloat(row.style.fontSize) * available / width) + "px"
				width = range.getBoundingClientRect().width
			}
			const characters = Array.from(row.textContent).length
			if (!characters || !width) return
			row.labelEl.textContent = Math.round(parseFloat(row.style.fontSize) * 0.75) + " pt"
			let spacing = Math.max(0, available - width) / characters
			for (let pass = 0; pass < 4; pass++) {
				row.style.letterSpacing = spacing + "px"
				const remaining = available - range.getBoundingClientRect().width
				if (Math.abs(remaining) < 0.05) break
				spacing += remaining / characters
			}
		})
	}
	fit()
	window.addEventListener("resize", fit)
}).catch(error => console.error("Waterfall loading failed:", error))
