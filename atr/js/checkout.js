const PAYPAL_CLIENT_ID = "AX1jmI9lD8kowbl5bAl_1QYP7XC7btI_t8AfZ1bj7vWl6yeg_Gz20PoZTAkTwH9tIU3JW9vTlXP73FCX"
const PAYPAL_CURRENCY = window.region.code
const CHECKOUT_POPUPS_URL = new URL("../checkout-popups.html", document.currentScript.src)

let checkoutTemplates = null
let checkoutOpening = false

function loadCheckoutTemplates() {
	if (!checkoutTemplates) {
		checkoutTemplates = fetch(CHECKOUT_POPUPS_URL).then(async response => {
			if (!response.ok) throw new Error("Checkout templates failed to load")
			const page = new DOMParser().parseFromString(await response.text(), "text/html")
			const dialog = page.querySelector("template#checkout-dialog")
			const payment = page.querySelector("template#checkout-payment")
			if (!dialog || !payment) throw new Error("Checkout templates are missing")
			return { dialog, payment }
		}).catch(error => {
			checkoutTemplates = null
			throw error
		})
	}
	return checkoutTemplates
}

let paypalLoading = null

function loadPayPal() {
	if (window.paypal) return Promise.resolve(window.paypal)
	if (!paypalLoading) {
		paypalLoading = new Promise((resolve, reject) => {
			const script = document.createElement("script")
			script.src = "https://www.paypal.com/sdk/js?client-id=" + encodeURIComponent(PAYPAL_CLIENT_ID) + "&currency=" + PAYPAL_CURRENCY + "&intent=capture&disable-funding=credit"
			script.onload = () => resolve(window.paypal)
			script.onerror = () => { paypalLoading = null; reject(new Error("PayPal failed to load")) }
			document.head.append(script)
		})
	}
	return paypalLoading
}

const CHECKOUT_MAX = 10000
const COMPACT_HEIGHT = 150

function shakeElement(el) {
	el.classList.remove("shake")
	void el.offsetWidth
	el.classList.add("shake")
}

function openLicenseWindow(event) {
	if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
	const { availWidth, availHeight, availLeft = 0, availTop = 0 } = window.screen
	const width = Math.min(760, availWidth)
	const height = Math.min(840, availHeight)
	const left = Math.round(availLeft + (availWidth - width) / 2)
	const top = Math.round(availTop + (availHeight - height) / 2)
	const popup = window.open("", "_blank", `popup,width=${width},height=${height},left=${left},top=${top}`)
	if (!popup) return
	event.preventDefault()
	popup.opener = null
	popup.location.replace(event.currentTarget.href)
}

async function openLicenseDialog(button, name, onAgree) {
	if (checkoutOpening || document.querySelector(".checkout-overlay[open]")) return
	checkoutOpening = true
	let templates
	try {
		templates = await loadCheckoutTemplates()
	} catch (error) {
		console.error(error)
		window.alert("Couldn’t open checkout. Check your connection and try again.")
		return
	} finally {
		checkoutOpening = false
	}

	const fonts = fontIds(button).map(id => window.ATR_FONTS[id])
	const openFont = fonts.every(font => font.status === "free")
	const overlay = document.importNode(templates.dialog.content, true).firstElementChild
	const box = overlay.querySelector(".checkout-box")
	const content = overlay.querySelector(".checkout-content")
	const title = content.querySelector("#checkout-title")
	title.textContent = name

	overlay.querySelector(".button-checkout-close").addEventListener("click", () => overlay.close())
	overlay.addEventListener("click", event => {
		if (event.target === overlay) overlay.close()
	})
	overlay.addEventListener("close", () => {
		overlay.remove()
		button.focus()
	})

	const license = content.querySelector("[data-license]")
	license.querySelectorAll(openFont ? "[data-paid-license]" : "[data-open-license]").forEach(node => node.remove())
	const link = license.querySelector("a")
	const url = new URL(link.getAttribute("href"), CHECKOUT_POPUPS_URL)
	if (openFont) url.search = "?family=" + encodeURIComponent(fonts[0].family)
	link.href = url.href
	const fullLicense = license.querySelector("[data-full-license]")
	fullLicense.href = link.href
	link.addEventListener("click", openLicenseWindow)
	fullLicense.addEventListener("click", openLicenseWindow)

	license.querySelector(".button-checkout-agree").addEventListener("click", () => {
		license.remove()
		onAgree(content, overlay, templates.payment)
	}, { once: true })

	const warning = content.querySelector("[data-phone-warning]")
	if (isPhone()) {
		license.remove()
		warning.querySelector(".button-checkout-agree").addEventListener("click", () => {
			warning.replaceWith(license)
			title.focus()
		}, { once: true })
	} else {
		warning.remove()
	}
	document.body.append(overlay)
	overlay.showModal()
	const syncHeight = () => {
		const height = content.getBoundingClientRect().height + box.offsetHeight - box.clientHeight
		box.style.setProperty("--checkout-height", "min(" + height + "px, calc(100vh - 32px))")
	}
	syncHeight()
	const resizeObserver = new ResizeObserver(syncHeight)
	resizeObserver.observe(content)
	overlay.addEventListener("close", () => resizeObserver.disconnect())
	title.focus()
}

function openDownloadLicense(button) {
	const name = button.parentElement.querySelector(".button-buy").dataset.name
	openLicenseDialog(button, name, (_content, overlay) => {
		overlay.close()
		location.assign(button.dataset.download)
	})
}

function openCheckout(button) {
	if (window.region.cuba) return
	openLicenseDialog(button, button.dataset.name, (content, overlay, payment) => showCheckout(button, content, overlay, payment))
}

function showCheckout(button, content, overlay, payment) {
	const price = Number(button.dataset.price)
	const minimum = Number(button.dataset.min || button.dataset.price)
	const moreAt = Number(button.dataset.moreAt ?? minimum)
	const free = button.dataset.free === "true"
	const style = button.dataset.style
	const downloadUrl = new URL("download" + (style ? "?style=" + encodeURIComponent(style) : ""), location.href).href

	const step = document.importNode(payment.content, true)
	step.querySelector("[data-currency-symbol]").replaceWith(window.region.symbol)
	step.querySelector("[data-currency-code]").replaceWith("\u00a0" + window.region.code + "\u00a0")
	const amountInput = step.querySelector(".checkout-amount-input")
	amountInput.setAttribute("aria-label", "Amount in " + window.region.name)
	const more = step.querySelector(".button-checkout-more")
	const moreLabel = more.textContent
	const hint = step.querySelector(".checkout-hint")
	const hintText = hint.querySelector("p")
	hintText.addEventListener("animationend", () => hintText.classList.remove("shake"))
	const wrap = step.querySelector(".button-group-checkout-wrap")
	const container = wrap.querySelector(".button-group-checkout")
	const block = wrap.querySelector(".checkout-block")
	wrap.querySelector(".button-checkout-free-download").href = downloadUrl
	const status = step.querySelector(".checkout-status")
	content.append(step)
	content.querySelector("h2").focus()

	const sizeObserver = new ResizeObserver(() => {
		const frame = container.querySelector("iframe")
		const height = (frame || container).getBoundingClientRect().height
		content.classList.toggle("compact", height > COMPACT_HEIGHT)
	})
	sizeObserver.observe(container)
	overlay.addEventListener("close", () => sizeObserver.disconnect())

	let payActions = null
	let userOpenedHint = false
	let hadError = false

	const currentAmount = () => {
		const text = amountInput.value.trim()
		if (text === "" || text === ".") return NaN
		const value = Number(text)
		return Number.isFinite(value) ? Math.round(value * 100) / 100 : NaN
	}
	const amountState = () => {
		const amount = currentAmount()
		if (free) {
			if (!Number.isNaN(amount) && amount < 0.01) return "free"
			if (Number.isNaN(amount)) return "empty"
		} else {
			if (Number.isNaN(amount)) return "empty"
			if (amount < minimum) return "low"
		}
		if (amount > CHECKOUT_MAX) return "high"
		return "ok"
	}
	const minimumLabel = window.region.symbol + (Number.isInteger(minimum) ? minimum : minimum.toFixed(2)) + " " + window.region.code

	const update = () => {
		const state = amountState()
		amountInput.style.width = Math.max(amountInput.value.length, 1) + "ch"
		const isError = state !== "ok" && state !== "free"
		if (isError) {
			hadError = true
			hintText.textContent = hintText.dataset[state].replace("{minimum}", minimumLabel)
		} else if (!hadError && userOpenedHint) {
			hintText.textContent = hintText.dataset.ok
		}
		hint.classList.toggle("open", isError || (userOpenedHint && !hadError))
		block.classList.toggle("on", isError)
		container.classList.toggle("disabled", isError)
		wrap.classList.toggle("free", state === "free")
		const amount = currentAmount()
		more.textContent = !Number.isNaN(amount) && Math.abs(amount - moreAt) < 0.005 ? moreLabel : more.dataset.custom
		if (payActions) state === "ok" ? payActions.enable() : payActions.disable()
		return state
	}

	amountInput.value = price.toFixed(2)
	update()

	amountInput.addEventListener("input", () => {
		const cleaned = amountInput.value.replace(/[^\d.]/g, "").replace(/(\..*?)\./g, "$1")
		if (cleaned !== amountInput.value) amountInput.value = cleaned
		update()
	})
	amountInput.addEventListener("focus", () => amountInput.select())
	amountInput.addEventListener("blur", () => {
		const amount = currentAmount()
		if (!Number.isNaN(amount)) amountInput.value = amount.toFixed(2)
		update()
	})
	amountInput.addEventListener("keydown", e => { if (e.key === "Enter") amountInput.blur() })

	const toggleMore = () => {
		userOpenedHint = true
		hadError = false
		update()
		amountInput.focus()
	}
	more.addEventListener("click", toggleMore)
	more.addEventListener("keydown", e => {
		if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleMore() }
	})
	block.addEventListener("click", () => shakeElement(hintText))

	if (PAYPAL_CLIENT_ID === "YOUR_PAYPAL_CLIENT_ID") {
		status.textContent = status.dataset.unconfigured
		return
	}
	status.textContent = status.dataset.loading
	loadPayPal().then(paypal => {
		if (!overlay.open) return
		status.textContent = ""
		return paypal.Buttons({
			style: { layout: "vertical", shape: "sharp", color: "white", label: "pay", tagline: false, height: 45 },
			onInit: (data, actions) => {
				payActions = actions
				update()
			},
			onClick: (data, actions) => {
				if (amountState() !== "ok") {
					shakeElement(hintText)
					return actions.reject()
				}
				status.textContent = ""
				amountInput.disabled = true
			},
			onCancel: () => { amountInput.disabled = false },
			onError: () => {
				amountInput.disabled = false
				status.textContent = status.dataset.error
			},
			createOrder: (data, actions) => actions.order.create({
				purchase_units: [{
					description: fontIds(button).map(id => window.ATR_FONTS[id].catalogueName + " ATR").join(", ") + " (American Type Revival)",
					amount: { currency_code: PAYPAL_CURRENCY, value: currentAmount().toFixed(2) }
				}],
				application_context: { shipping_preference: "NO_SHIPPING" }
			}),
			onApprove: (data, actions) => actions.order.capture().then(async details => {
				status.textContent = status.dataset.approved
				const capture = details?.purchase_units?.[0]?.payments?.captures?.[0]
				const paid = Number(capture?.amount?.value)
				const fontsElement = button.closest("[data-fonts]")
				if (fontsElement && typeof recordPayment === "function") {
					await recordPayment({
						id: data.orderID,
						ids: fontsElement.dataset.fonts.split(",").map(id => id.trim()),
						amount: paid > 0 ? paid : currentAmount()
					})
				}
				location.assign(downloadUrl)
			})
		}).render(container).then(() => {
			const frame = container.querySelector("iframe")
			if (overlay.open && frame) sizeObserver.observe(frame)
		})
	}).catch(() => {
		status.textContent = status.dataset.unavailable
	})
}

document.querySelectorAll(".button-buy[data-price]").forEach(button => {
	button.addEventListener("click", () => openCheckout(button))
})

const PRICE_PATTERN = /\$(\d+(?:\.\d+)?)[ \u00a0]USD/
const PIXELS_PER_DOLLAR = 10
const MAX_PRICE = 1000

function setupDraggablePrice(info) {
	const button = info.parentElement.querySelector(".button-buy[data-price]")
	if (!button) return
	const walker = document.createTreeWalker(info, NodeFilter.SHOW_TEXT)
	let textNode = null
	while (walker.nextNode()) {
		if (PRICE_PATTERN.test(walker.currentNode.textContent)) { textNode = walker.currentNode; break }
	}
	if (!textNode) return

	const match = textNode.textContent.match(PRICE_PATTERN)
	const decimals = match[1].includes(".") ? 2 : 0
	const isFamily = button.dataset.style === ""
	let defaultPrice = Number(match[1])
	let free
	let minimum
	const priceText = textNode.splitText(match.index)
	priceText.splitText(match[0].length)
	const price = document.createElement("span")
	price.className = "price-drag"
	price.textContent = window.region.format(defaultPrice, decimals)
	priceText.replaceWith(price)

	const siblings = () => document.querySelectorAll(".button-buy[data-price]")
	const group = [...siblings()].filter(b => b.dataset.name === button.dataset.name && b.dataset.style === button.dataset.style)
	let current = defaultPrice
	const isRaised = value => free || value > minimum
	const refresh = () => {
		free = !info.parentElement.querySelector(".button-download.locked")
		minimum = free ? 0 : defaultPrice
		if (isFamily) {
			const styles = [...document.querySelectorAll("#series-styles .button-group-series[data-fonts]")].map(row => ({
				price: Number(row.querySelector(".button-buy").dataset.list),
				unfunded: Boolean(row.querySelector(".button-download.locked"))
			}))
			const sum = list => list.reduce((total, style) => total + style.price, 0)
			const unfunded = styles.filter(style => style.unfunded)
			minimum = free ? 0 : unfunded.length === 1 ? unfunded[0].price : Math.ceil(sum(unfunded) * 2 / 3)
			const suggested = styles.length === 1 ? styles[0].price : Math.ceil(sum(styles) * 2 / 3)
			const wasDefault = current === defaultPrice
			defaultPrice = Math.max(suggested, minimum)
			apply(wasDefault ? defaultPrice : Math.max(current, minimum))
		}
		group.forEach(b => { b.dataset.min = minimum; b.dataset.free = free; b.dataset.moreAt = free ? 0 : defaultPrice })
		price.classList.toggle("raised", isRaised(current))
	}
	const apply = value => {
		current = value
		price.textContent = window.region.format(value, decimals)
		price.classList.toggle("raised", isRaised(value))
		group.forEach(b => { b.dataset.price = value })
	}
	refresh()
	document.addEventListener("fundingchange", refresh)

	price.addEventListener("pointerdown", e => {
		if (e.button !== 0) return
		e.preventDefault()
		price.setPointerCapture(e.pointerId)
		document.body.classList.add("price-dragging")
		document.body.classList.toggle("price-raised", isRaised(current))
		let raw = current
		let lastX = e.clientX
		const move = ev => {
			raw = Math.min(MAX_PRICE, Math.max(minimum, raw + (ev.clientX - lastX) / PIXELS_PER_DOLLAR))
			lastX = ev.clientX
			apply(Math.round(raw))
			document.body.classList.toggle("price-raised", isRaised(current))
		}
		const end = () => {
			price.removeEventListener("pointermove", move)
			price.removeEventListener("pointerup", end)
			price.removeEventListener("pointercancel", end)
			document.body.classList.remove("price-dragging", "price-raised")
		}
		price.addEventListener("pointermove", move)
		price.addEventListener("pointerup", end)
		price.addEventListener("pointercancel", end)
	})
}

document.querySelectorAll(".button-buy[data-price]").forEach(b => { b.dataset.list = b.dataset.price })
document.querySelectorAll(".style-info").forEach(setupDraggablePrice)
