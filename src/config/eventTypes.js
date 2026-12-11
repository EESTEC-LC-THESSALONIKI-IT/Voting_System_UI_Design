// Event types: the value is the backend EventType enum, the label is what the UI shows.
// ADVANCED_SKILLS_WORKSHOP keeps its stored value but is shown as "Soft Skills Workshop".
export const EVENT_TYPE_LABELS = {
    ADVANCED_SKILLS_WORKSHOP: 'Soft Skills Workshop',
    CONGRESS: 'Congress',
    EXCHANGE: 'Exchange',
    HOBOM: 'HOBOM',
    IMW: 'IMW',
    LRM: 'LRM',
    OPERATIONAL: 'Operational',
    SUBOM: 'SUBOM',
    WIBOM: 'WIBOM',
    WORKSHOP: 'Workshop',
}

export const EVENT_TYPES = Object.keys(EVENT_TYPE_LABELS)

export function eventTypeLabel(type) {
    return EVENT_TYPE_LABELS[type] ?? type?.replace(/_/g, ' ') ?? ''
}
