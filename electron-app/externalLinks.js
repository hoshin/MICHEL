function normalizeAllowedExternalUrl(rawUrl) {
    if (typeof rawUrl !== 'string') return null

    let url
    try {
        url = new URL(rawUrl)
    } catch {
        return null
    }

    if (url.protocol !== 'https:' || url.username || url.password || url.port) {
        return null
    }

    const isXPostIntent =
        url.hostname === 'x.com' &&
        url.pathname === '/intent/tweet' &&
        !url.hash
    const isFaceItRoom =
        url.hostname === 'www.faceit.com' &&
        /^\/en\/ow2\/room\/[A-Za-z0-9-]+$/.test(url.pathname) &&
        !url.search &&
        !url.hash

    return isXPostIntent || isFaceItRoom ? url.href : null
}

function registerExternalLinkHandler(webContents, shell, logger = console) {
    webContents.setWindowOpenHandler(({ url }) => {
        const externalUrl = normalizeAllowedExternalUrl(url)

        if (externalUrl) {
            shell.openExternal(externalUrl).catch((error) => {
                logger.error('Could not open external link', error)
            })
        }

        return { action: 'deny' }
    })
}

module.exports = { registerExternalLinkHandler }
