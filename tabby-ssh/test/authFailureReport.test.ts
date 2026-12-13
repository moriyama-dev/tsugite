import assert from 'node:assert/strict'
import test from 'node:test'
import { describeAuthFailure } from '../src/session/authMethodSelection.ts'
import type { AuthFailureFacts } from '../src/session/authMethodSelection.ts'

const facts = (overrides: Partial<AuthFailureFacts>): AuthFailureFacts => ({
    configuredAuth: 'publicKey',
    serverMethods: ['publickey'],
    attempts: [],
    privateKeysInProfile: 0,
    privateKeysFound: 0,
    privateKeysLoaded: 0,
    agentAvailable: false,
    promptCancelled: false,
    serverDisconnected: false,
    ...overrides,
})

test('says nothing was tried when no key is set and none was found', () => {
    const report = describeAuthFailure(facts({}))

    assert.deepEqual(report.serverMethods, ['publickey'])
    assert.deepEqual(report.attempts, [])
    assert.equal(report.nothingTried, 'no-private-key')
    assert.equal(report.mismatch, null)
})

test('blames the key files when the profile has keys that could not be read', () => {
    assert.equal(describeAuthFailure(facts({ privateKeysInProfile: 1 })).nothingTried, 'private-keys-unreadable')
})

test('blames the key files when keys were found but could not be used', () => {
    assert.equal(describeAuthFailure(facts({ configuredAuth: null, privateKeysFound: 2 })).nothingTried, 'private-keys-unreadable')
})

test('lists the keys that were tried', () => {
    const report = describeAuthFailure(facts({
        privateKeysInProfile: 1,
        privateKeysFound: 1,
        privateKeysLoaded: 1,
        attempts: [{ method: 'publickey', kind: 'private-key', detail: 'file:///keys/dev' }],
    }))

    assert.equal(report.nothingTried, null)
    assert.deepEqual(report.attempts.map(a => a.detail), ['file:///keys/dev'])
})

test('points out a password profile against a public-key-only server', () => {
    const report = describeAuthFailure(facts({ configuredAuth: 'password' }))

    assert.deepEqual(report.mismatch, { configured: 'password', serverMethods: ['publickey'] })
    assert.equal(report.nothingTried, 'no-matching-method')
})

test('points out keyboard-interactive against a password-only server', () => {
    const report = describeAuthFailure(facts({ configuredAuth: 'keyboardInteractive', serverMethods: ['password'] }))

    assert.deepEqual(report.mismatch, { configured: 'keyboard-interactive', serverMethods: ['password'] })
})

test('treats agent authentication as public key for the mismatch check', () => {
    assert.equal(describeAuthFailure(facts({ configuredAuth: 'agent', agentAvailable: true, attempts: [{ method: 'publickey', kind: 'agent' }] })).mismatch, null)
    assert.equal(describeAuthFailure(facts({ configuredAuth: 'agent', serverMethods: ['password'] })).mismatch?.configured, 'publickey')
})

test('says the agent was missing when the profile uses only the agent', () => {
    assert.equal(describeAuthFailure(facts({ configuredAuth: 'agent' })).nothingTried, 'no-agent')
})

test('does not claim a mismatch when the profile leaves the method automatic', () => {
    const report = describeAuthFailure(facts({ configuredAuth: null, serverMethods: ['password'] }))

    assert.equal(report.mismatch, null)
    assert.equal(report.nothingTried, 'no-matching-method')
})

test('reports a closed password prompt rather than a missing method', () => {
    const report = describeAuthFailure(facts({ configuredAuth: 'password', serverMethods: ['password'], promptCancelled: true }))

    assert.equal(report.mismatch, null)
    assert.equal(report.nothingTried, 'prompt-cancelled')
})

test('makes no mismatch claim when the server lists no methods', () => {
    const report = describeAuthFailure(facts({ configuredAuth: 'password', serverMethods: [] }))

    assert.equal(report.mismatch, null)
    assert.deepEqual(report.serverMethods, [])
})

test('leaves "none" out of the methods the server accepts', () => {
    assert.deepEqual(describeAuthFailure(facts({ serverMethods: ['none', 'publickey'] })).serverMethods, ['publickey'])
})

test('does not say nothing was tried when the server hung up', () => {
    const report = describeAuthFailure(facts({ serverDisconnected: true }))

    assert.equal(report.nothingTried, null)
    assert.equal(report.serverDisconnected, true)
})
