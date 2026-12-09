function isPhone() {
	const { userAgent, userAgentData } = navigator
	if (userAgentData?.mobile === false) return false
	return /\b(?:iPhone|iPod)\b/i.test(userAgent)
		|| (/\bAndroid\b/i.test(userAgent) && /\bMobile\b/i.test(userAgent) && !/\bTablet\b/i.test(userAgent))
}
