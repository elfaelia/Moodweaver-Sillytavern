// Minimal SillyTavern + DOM stubs so app/ modules load in Node.
const noopEl = () => new Proxy(function(){}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : (k === 'style' ? {} : (k==='dataset'?{}:noopEl())), apply: () => noopEl(), set: () => true });
globalThis.window = globalThis; 
globalThis.document = { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => noopEl(), body: noopEl(), readyState: 'complete', addEventListener(){} , documentElement: noopEl()};
globalThis.location = { search: '', href: 'http://x/', origin: 'http://x' };
globalThis.localStorage = { _m: new Map(), getItem(k){return this._m.get(k) ?? null}, setItem(k,v){this._m.set(k,String(v))}, removeItem(k){this._m.delete(k)} };
globalThis.requestAnimationFrame = f => setTimeout(f, 0);
export const C = {
  chat: [], chatMetadata: {}, chatId: 'chat1', groupId: null, characterId: 0, name1: 'Lily', name2: 'Damien',
  characters: [{ name: 'Damien', avatar: 'damien.png', description: 'Damien is a man. He is tall.', personality: '', scenario: '', first_mes: '', mes_example: '' }],
  groups: [], extensionSettings: {}, powerUserSettings: { persona_description: 'Lily is a woman. She is a nurse.' },
  saveMetadata: async () => {}, saveSettingsDebounced: () => {}, saveChat: async () => {}, setExtensionPrompt: (...a) => { (C.prompts ??= {})[a[0]] = a[1]; },
  eventSource: { on(){}, emit: async () => {}, once(){}, removeListener(){} }, eventTypes: new Proxy({}, { get: (t, k) => String(k) }),
  getTokenCountAsync: async t => Math.ceil(String(t).length / 4), loadWorldInfo: async () => null, saveWorldInfo: async () => {}, updateChatMetadata(){}, 
  substituteParams: s => s, getRequestHeaders: () => ({}),
};
globalThis.SillyTavern = { getContext: () => C };
globalThis.toastr = { info(){}, warning(){}, error(){}, success(){} };
globalThis.jQuery = undefined;
