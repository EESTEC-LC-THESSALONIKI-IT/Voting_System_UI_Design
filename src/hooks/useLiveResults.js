import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { fetchEventSource } from '@microsoft/fetch-event-source'
import { API_BASE_URL } from '../services/axiosClient'

// An error that must not trigger a reconnect (auth failure, poll not found)
class FatalSseError extends Error {}

const RETRY_MS = 3000

/**
 * useLiveResults
 *
 * Connects to GET /api/elections/results/{pollId}/stream via SSE.
 * Uses @microsoft/fetch-event-source to support the JWT Authorization header.
 *
 * - Reconnects when the connection drops or the server ends the stream
 *   (the server's emitter times out after 30 minutes).
 * - Stops on 'poll-closed' and refreshes the polls list, so the page can
 *   switch to the final result.
 * - Disconnects on unmount or when enabled flips to false.
 *
 * @param {number} pollId
 * @param {boolean} enabled  pass (poll.status === 'VOTING_OPEN')
 */
export function useLiveResults(pollId, enabled = true) {
    const queryClient = useQueryClient()
    const [results, setResults]     = useState(null)
    const [connected, setConnected] = useState(false)
    const [error, setError]         = useState(null)

    // AbortController to cancel the fetch-event-source request
    const abortRef = useRef(null)

    useEffect(() => {
        // The previous connection was already closed by this effect's cleanup
        if (!pollId || !enabled) return

        const controller = new AbortController()
        abortRef.current = controller
        let pollClosed = false

        const token = sessionStorage.getItem('token')
        const url   = `${API_BASE_URL}/elections/results/${pollId}/stream`

        fetchEventSource(url, {
            signal: controller.signal,
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: 'text/event-stream',
            },

            async onopen(response) {
                if (response.ok) {
                    setConnected(true)
                    setError(null)
                    return
                }
                if (response.status === 401) {
                    // Token expired: same behaviour as axiosClient
                    sessionStorage.removeItem('token')
                    sessionStorage.removeItem('user')
                    window.location.href = '/login'
                }
                throw new FatalSseError(`Live results unavailable (${response.status}).`)
            },

            onmessage(event) {
                // Backend events: 'poll-result' (JSON) and 'poll-closed' (text)
                if (event.event === 'poll-closed') {
                    pollClosed = true
                    setConnected(false)
                    queryClient.invalidateQueries({ queryKey: ['polls'] })
                    queryClient.invalidateQueries({ queryKey: ['electionResults', pollId] })
                    return
                }
                if (!event.data) return
                try {
                    setResults(JSON.parse(event.data))
                } catch {
                    // heartbeat / non-JSON ping: ignore
                }
            },

            onclose() {
                setConnected(false)
                if (pollClosed) return
                // Server ended the stream while voting is still open: reconnect
                throw new Error('Live results stream ended.')
            },

            onerror(err) {
                if (controller.signal.aborted) return // intentional close
                setConnected(false)
                if (err instanceof FatalSseError) {
                    setError(err.message)
                    throw err // stop retrying
                }
                setError('Live results connection lost. Reconnecting…')
                return RETRY_MS
            },

            openWhenHidden: true,
        }).catch(() => {
            // Stopped for good (fatal error): state is already set above
        })

        return () => {
            controller.abort()
            abortRef.current = null
            setConnected(false)
        }
    }, [pollId, enabled, queryClient])

    const totalVotes = results?.candidates?.reduce(
        (sum, c) => sum + (c.forVotes ?? 0) + (c.againstVotes ?? 0) + (c.blankVotes ?? 0),
        0
    ) ?? 0

    return { results, totalVotes, connected, error }
}
