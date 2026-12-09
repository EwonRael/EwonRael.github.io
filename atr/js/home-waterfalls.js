const waterfallLines = document.getElementById("waterfall-lines")
document.querySelectorAll(".waterfall").forEach(card => {
    card.append(waterfallLines.content.cloneNode(true))
})

fetch("specimen-lines.json").then(r => r.json()).then(async lines => {
    await Promise.all([...document.querySelectorAll('.waterfall')].map(card => {
        const style = getComputedStyle(card)
        return document.fonts.load(`${style.fontWeight} 96px ${style.fontFamily}`)
    }))
    await document.fonts.load('400 24px "TiffanyGothicAlternateG"', 'g')
    document.querySelectorAll(".waterfall").forEach(card => {
        const key = card.dataset.fontId
        const fontLines = lines[key]
        if (!fontLines) return
        card.querySelectorAll("span").forEach(span => {
            const options = fontLines[span.dataset.size]
            if (options && options.length) {
                span.textContent = options[Math.floor(Math.random() * options.length)]
            }
        })
    })
    function fit(spans = document.querySelectorAll('.waterfall span')) {
        spans.forEach(span => {
            const size = Number(span.dataset.size)
            const style = getComputedStyle(span)
            const available = parseFloat(style.width) - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
            if (available <= 0) return
            // Scale the whole waterfall with the card, including above its
            // original desktop width. Long lines are scaled down; short lines
            // get tracking below so they still fill the card.
            span.style.fontSize = `${size * available / 296}px`
            span.style.letterSpacing = '0px'
            const range = document.createRange()
            range.selectNodeContents(span)
            let width = range.getBoundingClientRect().width
            if (width > available) {
                span.style.fontSize = `${parseFloat(span.style.fontSize) * available / width}px`
                width = range.getBoundingClientRect().width
            }
            // Short lines would otherwise leave a ragged gap on the right.
            // Spread the remaining width through the tracking, as the family
            // pages already do for their specimen waterfalls.
            const characters = Array.from(span.textContent).length
            if (characters > 1 && width < available) {
                let spacing = (available - width) / characters
                for (let pass = 0; pass < 4; pass++) {
                    span.style.letterSpacing = `${spacing}px`
                    const remaining = available - range.getBoundingClientRect().width
                    if (Math.abs(remaining) < 0.05) break
                    spacing += remaining / characters
                }
            }
        })
    }
    fit()
    const waterfalls = document.getElementById('waterfalls')
    function switchLine(span) {
        if (!span || !waterfalls.contains(span)) return
        const card = span.closest('.waterfall')
        const key = card.dataset.fontId
        const options = (lines[key]?.[span.dataset.size] || []).filter(text => text !== span.textContent)
        if (!options.length) return
        span.textContent = options[Math.floor(Math.random() * options.length)]
        fit([span])
    }
    // Delegation also handles cards cloned by the sorting animation.
    let hoverTimer
    let hoveredLine
    function cancelHover() {
        clearTimeout(hoverTimer)
        hoveredLine = null
    }
    waterfalls.addEventListener('pointerover', event => {
        if (event.pointerType === 'touch') return
        const span = event.target.closest('.waterfall span')
        if (!span || span === hoveredLine) return
        cancelHover()
        hoveredLine = span
        hoverTimer = setTimeout(() => {
            if (span.isConnected && span.matches(':hover')) switchLine(span)
        }, 3000)
    })
    waterfalls.addEventListener('pointerout', event => {
        if (hoveredLine && !hoveredLine.contains(event.relatedTarget)) cancelHover()
    })
    waterfalls.addEventListener('pointerdown', cancelHover)
    window.addEventListener('blur', cancelHover)
    document.addEventListener('visibilitychange', cancelHover)
    window.addEventListener('resize', () => fit())
    new MutationObserver(records => {
        if (records.some(record => [...record.addedNodes].some(node => node.nodeType === 1))) fit()
    }).observe(document.getElementById('waterfalls'), {childList: true})
}).catch(error => console.error('Waterfall loading failed:', error))
