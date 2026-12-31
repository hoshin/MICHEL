const { fn } = require('jest-mock')
const { describe, expect, it } = require('@jest/globals')
const {
    registerExternalLinkHandler,
} = require('./externalLinks')

function setup() {
    const setWindowOpenHandler = fn()
    const openExternal = fn(() => Promise.resolve())
    const error = fn()
    const webContents = { setWindowOpenHandler }
    const shell = { openExternal }
    const logger = { error }

    registerExternalLinkHandler(webContents, shell, logger)

    return {
        openExternal,
        error,
        handler: setWindowOpenHandler.mock.calls[0][0],
    }
}

describe('registerExternalLinkHandler', () => {
    it('should open a valid X intent externally and deny an Electron popup', () => {
        const { handler, openExternal } = setup()
        const url = 'https://x.com/intent/tweet?text=Team%20Liquid%20vs%20Fnatic'

        const result = handler({ url })

        expect(openExternal).toHaveBeenCalledWith(url)
        expect(result).toEqual({ action: 'deny' })
    })

    it('should preserve encoded post text and nested URLs', () => {
        const { handler, openExternal } = setup()
        const url = 'https://x.com/intent/tweet?text=Hello%20%26%20https%3A%2F%2Fexample.com%2Fa%3Fx%3D1%26y%3D2'

        handler({ url })

        expect(openExternal).toHaveBeenCalledWith(url)
    })

    it('should preserve the existing FaceIt room link behavior', () => {
        const { handler, openExternal } = setup()
        const url = 'https://www.faceit.com/en/ow2/room/match-123'

        const result = handler({ url })

        expect(openExternal).toHaveBeenCalledWith(url)
        expect(result).toEqual({ action: 'deny' })
    })

    it.each([
        'http://x.com/intent/tweet?text=hello',
        'https://x.com.evil.example/intent/tweet?text=hello',
        'https://x.com@evil.example/intent/tweet?text=hello',
        'https://evil.example@x.com/intent/tweet?text=hello',
        'https://x.com:444/intent/tweet?text=hello',
        'https://x.com/other?text=hello',
        'https://www.faceit.com.evil.example/en/ow2/room/match-123',
        'https://www.faceit.com/en/ow2/other/match-123',
        'https://example.com/intent/tweet?text=hello',
        'javascript:alert(1)',
        'data:text/html,hello',
        'file:///tmp/index.html',
        'not a URL',
        null,
        undefined,
        42,
    ])('should deny unsafe or unsupported URL %s', (url) => {
        const { handler, openExternal } = setup()

        const result = handler({ url })

        expect(openExternal).not.toHaveBeenCalled()
        expect(result).toEqual({ action: 'deny' })
    })

    it('should handle external opening failures', async () => {
        const { handler, openExternal, error } = setup()
        const failure = new Error('No browser available')
        openExternal.mockReturnValue(Promise.reject(failure))

        handler({ url: 'https://x.com/intent/tweet?text=hello' })
        await Promise.resolve()

        expect(error).toHaveBeenCalledWith(
            'Could not open external link',
            failure
        )
    })
})
