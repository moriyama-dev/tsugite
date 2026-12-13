export interface AuthenticationFailure {
    partialSuccess?: boolean
    remainingMethods: string[]
}

export interface AuthenticationPlan<T> {
    remainingMethods: T[]
    allowedMethods: string[]
}

export function selectNextAuthMethod<T> (
    remainingMethods: readonly T[],
    allowedMethods: readonly string[],
    getAuthType: (method: T) => string,
): T|undefined {
    if (!allowedMethods.length) {
        return remainingMethods[0]
    }
    return remainingMethods.find(method => allowedMethods.includes(getAuthType(method)))
}

export function updateAuthPlanAfterFailure<T> (
    remainingMethods: readonly T[],
    failure: AuthenticationFailure,
    getAuthType: (method: T) => string,
    createPartialSuccessFallback: (authType: string) => T|null,
): AuthenticationPlan<T> {
    const updatedRemainingMethods = [...remainingMethods]
    const updatedAllowedMethods = [...failure.remainingMethods]

    if (failure.partialSuccess) {
        for (const authType of updatedAllowedMethods) {
            if (!updatedRemainingMethods.some(method => getAuthType(method) === authType)) {
                const fallback = createPartialSuccessFallback(authType)
                if (fallback) {
                    updatedRemainingMethods.push(fallback)
                }
            }
        }
    }

    return {
        remainingMethods: updatedRemainingMethods,
        allowedMethods: updatedAllowedMethods,
    }
}

/** What was sent to the server during one authentication */
export interface AuthAttempt {
    /** Method name in the SSH protocol, e.g. "publickey" */
    method: string
    kind: 'private-key'|'agent'|'saved-password'|'password'|'keyboard-interactive'
    /** Key file name, or the agent key's fingerprint */
    detail?: string
}

/** The profile's authentication setting, as SSHProfileOptions.auth */
export type ConfiguredAuth = null|'password'|'publicKey'|'agent'|'keyboardInteractive'

export interface AuthFailureFacts {
    configuredAuth: ConfiguredAuth
    /** Methods the server listed in its answer to "none"; empty when it listed none */
    serverMethods: readonly string[]
    attempts: readonly AuthAttempt[]
    privateKeysInProfile: number
    /** Private key files that could be read, from the profile or found in ~/.ssh */
    privateKeysFound: number
    /** Of those, the ones that could be used (parsed, and decrypted if needed) */
    privateKeysLoaded: number
    agentAvailable: boolean
    /** A password or keyboard-interactive prompt was closed without an answer */
    promptCancelled: boolean
    /** The server closed the connection before it was over */
    serverDisconnected: boolean
}

export type NothingTriedReason = 'no-private-key'|'private-keys-unreadable'|'no-agent'|'no-matching-method'|'prompt-cancelled'

export interface AuthFailureReport {
    serverMethods: string[]
    attempts: AuthAttempt[]
    /** Set when nothing at all was sent to the server */
    nothingTried: NothingTriedReason|null
    /** Set when the profile asks for a method the server does not take */
    mismatch: { configured: string, serverMethods: string[] }|null
    serverDisconnected: boolean
}

const CONFIGURED_AUTH_METHOD: Record<Exclude<ConfiguredAuth, null>, string> = {
    password: 'password',
    publicKey: 'publickey',
    agent: 'publickey',
    keyboardInteractive: 'keyboard-interactive',
}

/** Explains a failed authentication from what was set, offered and tried */
export function describeAuthFailure (facts: AuthFailureFacts): AuthFailureReport {
    const serverMethods = facts.serverMethods.filter(m => m !== 'none')
    const configuredMethod = facts.configuredAuth ? CONFIGURED_AUTH_METHOD[facts.configuredAuth] : null

    const mismatch = configuredMethod && serverMethods.length && !serverMethods.includes(configuredMethod)
        ? { configured: configuredMethod, serverMethods }
        : null

    let nothingTried: NothingTriedReason|null = null
    if (!facts.attempts.length && !facts.serverDisconnected) {
        const keysWanted = facts.configuredAuth === null || facts.configuredAuth === 'publicKey'
        const publicKeyAccepted = !serverMethods.length || serverMethods.includes('publickey')
        if (mismatch) {
            nothingTried = 'no-matching-method'
        } else if (facts.promptCancelled) {
            nothingTried = 'prompt-cancelled'
        } else if (facts.configuredAuth === 'agent' && !facts.agentAvailable) {
            nothingTried = 'no-agent'
        } else if (keysWanted && publicKeyAccepted && !facts.privateKeysLoaded) {
            nothingTried = facts.privateKeysInProfile || facts.privateKeysFound ? 'private-keys-unreadable' : 'no-private-key'
        } else {
            nothingTried = 'no-matching-method'
        }
    }

    return {
        serverMethods,
        attempts: [...facts.attempts],
        nothingTried,
        mismatch,
        serverDisconnected: facts.serverDisconnected,
    }
}
