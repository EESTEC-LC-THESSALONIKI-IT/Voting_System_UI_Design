import { useParams, useNavigate } from 'react-router-dom'
import { useLiveResults } from '../hooks/useLiveResults'
import { usePolls } from '../hooks/usePolls'
import { useElectionResults } from '../hooks/useVoting'
import styles from './LiveResultsPage.module.css'

// --- Helpers ---

function pct(part, total) {
    if (!total || total === 0) return 0
    return Math.min(100, Math.round((part / total) * 100))
}

function QuorumBar({ votes, quorum }) {
    const reached = quorum > 0 && votes >= quorum
    const progress = pct(votes, quorum)

    return (
        <div className={styles.quorumSection}>
            <div className={styles.quorumHeader}>
                <span className={styles.quorumLabel}>Quorum Progress</span>
                <span className={`${styles.quorumCount} ${reached ? styles.quorumReached : ''}`}>
                    {votes} / {quorum > 0 ? quorum : '—'}
                </span>
            </div>
            <div className={styles.quorumTrack}>
                <div
                    className={`${styles.quorumFill} ${reached ? styles.quorumFillReached : ''}`}
                    style={{ width: `${Math.min(progress, 100)}%` }}
                />
                {/* Quorum threshold marker at 100% — visual boundary */}
                <div className={styles.quorumMarker} />
            </div>
            {reached && (
                <p className={styles.quorumReachedMsg}>✓ Quorum reached</p>
            )}
        </div>
    )
}

function CandidateRow({ candidate, rank }) {
    const { candidateName, forVotes = 0, againstVotes = 0, blankVotes = 0 } = candidate
    const candidateTotal = forVotes + againstVotes + blankVotes
    const forPct   = pct(forVotes, candidateTotal)
    const againstPct = pct(againstVotes, candidateTotal)
    const blankPct = pct(blankVotes, candidateTotal)

    return (
        <div className={`${styles.candidateCard} ${rank === 1 ? styles.candidateLeader : ''} cornerMarks`}>
            <div className={styles.candidateHeader}>
                {rank === 1 && <span className={styles.leadBadge}>LEADING</span>}
                <span className={styles.candidateName}>{candidateName}</span>
                <span className={styles.candidateTotal}>{candidateTotal} votes</span>
            </div>

            <div className={styles.voteBreakdown}>
                {/* FOR */}
                <div className={styles.voteRow}>
                    <span className={styles.voteLabel}>FOR</span>
                    <div className={styles.barTrack}>
                        <div className={styles.barFillFor} style={{ width: `${forPct}%` }} />
                    </div>
                    <span className={styles.voteNum}>{forVotes} <em>({forPct}%)</em></span>
                </div>
                {/* AGAINST */}
                <div className={styles.voteRow}>
                    <span className={styles.voteLabel}>AGAINST</span>
                    <div className={styles.barTrack}>
                        <div className={styles.barFillAgainst} style={{ width: `${againstPct}%` }} />
                    </div>
                    <span className={styles.voteNum}>{againstVotes} <em>({againstPct}%)</em></span>
                </div>
                {/* BLANK */}
                <div className={styles.voteRow}>
                    <span className={styles.voteLabel}>BLANK</span>
                    <div className={styles.barTrack}>
                        <div className={styles.barFillBlank} style={{ width: `${blankPct}%` }} />
                    </div>
                    <span className={styles.voteNum}>{blankVotes} <em>({blankPct}%)</em></span>
                </div>
            </div>
        </div>
    )
}

// Sort candidates by FOR votes descending to assign rank
function rankCandidates(candidates) {
    if (!candidates?.length) return []
    return [...candidates]
        .sort((a, b) => (b.forVotes ?? 0) - (a.forVotes ?? 0))
        .map((c, i) => ({ ...c, rank: i + 1 }))
}

// --- Page ---

// Statuses after the moderator closed the round
const CLOSED_MESSAGES = {
    WINNER_DECLARED:             '⚑ Voting has closed — final results',
    TIE_REQUIRES_NEW_BOARD_VOTE: '⚑ Voting has closed — tie, a new board vote is required',
    REQUIRES_NEXT_ROUND:         '⚑ Round closed — no majority, a next round is required',
}

export default function LiveResultsPage() {
    const params   = useParams()
    const pollId   = Number(params.pollId)
    const navigate = useNavigate()
    const { data: polls, isLoading: pollsLoading } = usePolls()

    // Find poll from the polls list (already cached by the Polls page)
    const poll = polls?.find(p => p.id === pollId)
    const isVotingOpen = poll?.status === 'VOTING_OPEN'
    const closedMsg = poll ? CLOSED_MESSAGES[poll.status] : null

    // Live stream while voting is open; the stored result otherwise
    // (and as the first paint before the stream's first event)
    const live = useLiveResults(pollId, isVotingOpen)
    const { data: fetched } = useElectionResults(pollId)
    const results = (isVotingOpen && live.results) || fetched
    const { connected, error } = live
    const totalVotes = results?.candidates?.reduce(
        (sum, c) => sum + (c.forVotes ?? 0) + (c.againstVotes ?? 0) + (c.blankVotes ?? 0),
        0
    ) ?? 0
    const showResults = !!results && (isVotingOpen || !!closedMsg)

    const ranked     = rankCandidates(results?.candidates)
    const quorum     = results?.electoralBodyCount ?? poll?.electoralBodyCount ?? 0
    const winner     = results?.winner

    return (
        <main className={styles.page}>
            <div className="bpGlow" />
            <div className="bpGrid" />

            {/* Top bar */}
            <div className={styles.topBar}>
                <button className={styles.backBtn} onClick={() => navigate(-1)}>
                    ← Back
                </button>
                <div className={styles.topBarCenter}>
                    <span className={styles.pageLabel}>Live Results</span>
                    <span className={styles.pollTitle}>{poll?.title ?? `Poll #${pollId}`}</span>
                </div>
                <div className={styles.connStatus}>
                    <span className={`${styles.connDot} ${connected ? styles.connAlive : styles.connDead}`} />
                    <span className={styles.connLabel}>{connected ? 'Live' : isVotingOpen ? 'Disconnected' : 'Closed'}</span>
                </div>
            </div>

            {/* Voting closed banner */}
            {closedMsg && (
                <div className={styles.closedBanner}>{closedMsg}</div>
            )}

            {/* SSE error */}
            {error && isVotingOpen && (
                <div className={styles.errorBanner}>{error}</div>
            )}

            {/* No votes yet */}
            {isVotingOpen && !results?.candidates?.length && !error && (
                <div className={styles.waitingState}>
                    <div className={styles.pulse} />
                    <p>Waiting for votes...</p>
                </div>
            )}

            {/* Poll not found or not started */}
            {!pollsLoading && !poll && (
                <div className={styles.waitingState}>
                    <p>Poll not found.</p>
                </div>
            )}
            {poll?.status === 'PENDING' && (
                <div className={styles.waitingState}>
                    <p>Voting is not open for this poll yet.</p>
                </div>
            )}

            {showResults && (
                <div className={styles.content}>

                    {/* Winner banner */}
                    {winner && (
                        <div className={styles.winnerBanner}>
                            🏆 Winner: <strong>{winner}</strong>
                        </div>
                    )}

                    {/* Quorum progress */}
                    <QuorumBar votes={totalVotes} quorum={quorum} />

                    {/* Total vote counter */}
                    <div className={styles.totalRow}>
                        <span className={styles.totalLabel}>Total Votes Cast</span>
                        <span className={styles.totalCount}>{totalVotes}</span>
                    </div>

                    {/* Candidate breakdown */}
                    <div className={styles.candidates}>
                        {ranked.map(c => (
                            <CandidateRow
                                key={c.candidateName}
                                candidate={c}
                                rank={c.rank}
                            />
                        ))}
                    </div>

                </div>
            )}
        </main>
    )
}