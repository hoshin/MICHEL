import {describe, expect, it, jest} from '@jest/globals'
import './index.js'

jest.mock('express', () => {
    const app = {
        get: jest.fn(),
        post: jest.fn(),
        use: jest.fn(),
        listen: jest.fn(() => ({on: jest.fn()})),
    }
    const express = Object.assign(jest.fn(() => app), {json: jest.fn()})
    return {__esModule: true, default: express, __app: app}
})

jest.mock('./handlers/home.js', () => ({
    MichelBackService: jest.fn(() => ({
        startCollectingTimecodes: jest.fn(),
        pinTimecode: jest.fn(),
        wipeTimecodes: jest.fn(),
    })),
}))

jest.mock('ws', () => ({
    WebSocketServer: jest.fn(() => ({
        handleUpgrade: jest.fn(),
        on: jest.fn(),
    })),
}))

describe('HTTP timecode routes', () => {
    const {__app: app} = jest.requireMock<any>('express')
    const {MichelBackService} = jest.requireMock<any>('./handlers/home.js')
    const service = MichelBackService.mock.results[0].value

    it.each([
        ['/start-collecting-timecodes', 'startCollectingTimecodes'],
        ['/pin-timecode', 'pinTimecode'],
        ['/wipe-timecodes', 'wipeTimecodes'],
    ])('should proxy POST %s directly to %s', (path, handlerName) => {
        const route = app.post.mock.calls.find(([candidate]) => candidate === path)
        expect(route).toBeDefined()
        const res = {}

        route![1]({}, res)

        expect(service[handlerName]).toHaveBeenCalledTimes(1)
        expect(service[handlerName]).toHaveBeenCalledWith(res)
    })
})
