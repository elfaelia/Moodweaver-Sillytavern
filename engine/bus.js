// 3.0: the event bus. SillyTavern's events come in once, here, under plain names, and every part of Moodweaver that
// cares subscribes to the name. One failing listener no longer stops the others.
//   chat   a chat opened or switched
//   change a message arrived, was swiped, edited or deleted
//   start / end / stop   a reply started, finished or was stopped
//   lore   lorebook entries fired
const subs = new Map();
export function on(topic, fn) { if (!subs.has(topic)) subs.set(topic, []); subs.get(topic).push(fn); return () => subs.set(topic, subs.get(topic).filter(f => f !== fn)); }
export function emit(topic, ...args) {
    for (const fn of subs.get(topic) ?? []) { try { const r = fn(...args); if (r?.catch) r.catch(err => console.warn(`[Moodweaver] ${topic}`, err)); } catch (err) { console.warn(`[Moodweaver] ${topic}`, err); } }
}
// SillyTavern event names for each topic. A name this SillyTavern doesn't have is skipped.
export const ST_TOPICS = {
    chat: ['CHAT_CHANGED'],
    change: ['MESSAGE_RECEIVED', 'CHARACTER_MESSAGE_RENDERED', 'MESSAGE_SWIPED', 'MESSAGE_SWIPE_DELETED', 'MESSAGE_EDITED', 'MESSAGE_UPDATED', 'MESSAGE_DELETED', 'CHARACTER_FIRST_MESSAGE_SELECTED'],
    more: ['MORE_MESSAGES_LOADED'],
    start: ['GENERATION_STARTED'],
    end: ['GENERATION_ENDED'],
    stop: ['GENERATION_STOPPED'],
    lore: ['WORLD_INFO_ACTIVATED'],
    profile: ['CONNECTION_PROFILE_CREATED', 'CONNECTION_PROFILE_DELETED', 'CONNECTION_PROFILE_UPDATED'],
};
export function wireSillyTavern(eventSource, eventTypes) {
    for (const [topic, names] of Object.entries(ST_TOPICS)) for (const name of names) if (eventTypes[name]) eventSource.on(eventTypes[name], (...a) => emit(topic, ...a));
}
