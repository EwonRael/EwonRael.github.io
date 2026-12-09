const SIZES = [96, 72, 60, 48, 36, 30, 24, 18, 14, 12]
const FONTS = [
	{ key: "HoboATR-Regular",        family: "Hobo ATR",        weight: 400 },
	{ key: "HoboATR-Light",    family: "Hobo ATR",        weight: 300 },
	{ key: "NewsprintGothicATR-Article",     family: "Newsprint Gothic ATR",     weight: 400 },
	{ key: "TiffanyGothicATR-Regular", family: "Tiffany Gothic ATR", weight: 400 },
]
const TARGET = 328 - 2 - 30  // border-box card minus borders and span padding
const KEEP = 10

function shuffle(arr) {
	const a = [...arr]
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]]
	}
	return a
}

async function main() {
	const status = document.getElementById("status")
	const bank = await (await fetch("specimen-words.json")).json()
	// force-load each font/weight before measuring, or canvas falls back silently
	for (const font of FONTS) {
		for (const size of SIZES) {
			await document.fonts.load(`${font.weight} ${size}px "${font.family}"`, "Hamburgefonstiv")
		}
	}
	const ctx = document.createElement("canvas").getContext("2d")
	const result = {}

	for (const font of FONTS) {
		result[font.key] = {}
		for (const size of SIZES) {
			status.textContent = `${font.key} @ ${size}px…`
			await new Promise(r => setTimeout(r))  // let status paint
			const measure = text => {
				ctx.font = `${font.weight} ${size}px "${font.family}"`
				return ctx.measureText(text).width
			}
			const fitting = []
			for (const word of bank) {
				const w = measure(word)
				if (w <= TARGET && w >= TARGET * 0.94 && /^[A-Z][A-Za-z ,&'’.-]+$/.test(word) && !/\b(?:Point|Series|font|fonts)\b/i.test(word)) fitting.push([word, w])
			}
			const candidates = fitting
				.sort((a, b) => b[1] - a[1])
				.slice(0, 40)
			result[font.key][size] = candidates.slice(0, KEEP)
				.map(([line]) => line)
		}
	}

	const blob = new Blob([JSON.stringify(result, null, 1)], { type: "application/json" })
	const a = document.createElement("a")
	a.href = URL.createObjectURL(blob)
	a.download = "specimen-lines.json"
	a.textContent = "Download specimen-lines.json"
	status.textContent = "done! "
	status.appendChild(a)
}
main().catch(e => document.getElementById("status").textContent = "ERROR: " + e.message)
