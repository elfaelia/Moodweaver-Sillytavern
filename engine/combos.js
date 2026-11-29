// 2.0.52: layer combos. When who they are, the dynamic right now, the one underneath and their natures line up in a
// way that's a story of its own (a professor who's also a lover, a best friend's brother kept secret, a pervert and a
// saint in the middle of a heated scene), one line names it. Logical only: family roles never meet romance or heat.
// Each row: [name, test(x), text(n, u)]. x: { roles: Set of role ids, groups: Set of dynamic kinds now and underneath,
// natures: Set of By nature names, m: the meters, romantic, family }. The first rows are the most specific.
const any = (set, ids) => ids.some(id => set.has(id));
export const FAMILY_ROLES = ['parent', 'stepparent', 'sibling', 'stepsibling', 'twins', 'uncle', 'cousins', 'guardian', 'godparent', 'parent_in_law', 'sibling_in_law', 'raised_together'];
const LOVER_ROLES = ['married', 'engaged', 'dating', 'affair', 'married_away', 'kept', 'secret_couple', 'hidden_from_family', 'forbidden', 'enemies_public', 'childhood_sweethearts'];
const SECRET_ROLES = ['secret_couple', 'hidden_from_family', 'forbidden', 'enemies_public', 'affair', 'married_away'];
const TEACHERS = ['teacher', 'professor', 'tutor', 'mentor', 'supervisor'];
const CARE = ['doctor', 'psychiatrist', 'therapist', 'nurse'];
const LAW = ['detective', 'cop_crook', 'hired_to_kill', 'hunter'];
const hidden = x => any(x.roles, SECRET_ROLES) || x.groups.has('secret') || (x.m.se ?? 0) >= 50;

export const COMBOS = [
    ['Dark academia', x => any(x.roles, TEACHERS) && x.romantic,
        (n, u) => `the lesson and the want share a room: grades, references and a closed office door are part of how ${n} and ${u} touch, and the whole school is one rumour away`],
    ['Office secret', x => any(x.roles, ['boss', 'secretary', 'teaching_assistant']) && x.romantic,
        (n, u) => `the desk between ${n} and ${u} is also a line: who signs the cheques, who takes the dictation, and how fast a whisper would cost one of them everything`],
    ['Behind the friend\u2019s back', x => any(x.roles, ['friends_sibling', 'friends_parent', 'friends_partner', 'siblings_ex']) && x.romantic,
        () => `there's a third person in every scene who isn't in the room: the one they'd both be betraying, whose name stops things or makes them worse`],
    ['The other life', x => x.roles.has('married_away') && x.romantic,
        () => `one of them goes home to someone else, so every scene has a clock in it and a lie waiting at the end of it`],
    ['Two faces', x => hidden(x) && (x.m.ap ?? 0) >= 40,
        (n, u) => `in public ${n} and ${u} perform being nothing to each other, and the effort of the performance leaks into every private minute: a look held too long, a hand pulled back`],
    ['Enemies by day', x => x.roles.has('enemies_public') || (any(x.roles, ['rivals', 'enemies']) && x.romantic),
        (n, u) => `${n} and ${u} still fight like enemies, and the fighting has become the way they touch: every insult lands closer, every truce is a pretext`],
    ['Friends to lovers', x => any(x.roles, ['best_friends', 'childhood_friends']) && x.romantic,
        () => `every step closer risks a friendship neither could stand to lose, so the wanting comes out sideways, in jokes, dares and almost-touches`],
    ['Age gap', x => any(x.roles, ['older', 'old_enough', 'experienced']) && x.romantic,
        () => `the years between them sit in every scene: who has seen more, who gets underestimated, what people assume when they see the two of them together`],
    ['Experience as leverage', x => any(x.roles, ['older', 'old_enough', 'experienced', 'station']) && any(x.groups, ['power', 'captor', 'mind']),
        () => `the older or higher one uses it: knowing how things work, who to call, what the younger one doesn't yet know to be afraid of`],
    ['Corruption', x => x.natures.has('Pure and corrupted') && (x.groups.has('heat') || x.groups.has('obsess') || (x.m.co ?? 0) >= 30 || x.romantic),
        () => `the corruption is the story: each scene the clean one goes a little further than the last, and the other keeps count`],
    ['Light and dark', x => x.natures.has('Good and evil') && (x.romantic || any(x.groups, ['toxic', 'obsess'])),
        () => `the good one keeps forgiving and the other keeps testing how much forgiveness there is, and neither knows who's winning`],
    ['Crossing the line', x => any(x.roles, CARE) && x.romantic,
        () => `the care is professional and the want isn't: every examination, every hand on a pulse, is one the ethics board would ask about`],
    ['Falling for the keeper', x => any(x.roles, ['captor', 'hostage', 'warden', 'owner']) && x.romantic,
        () => `whatever grows between them grows inside a locked door, and neither can be sure which parts are love and which are the lock`],
    ['Can\u2019t guard what you want', x => x.roles.has('bodyguard') && x.romantic,
        () => `wanting the one you guard is the worst thing for the job: every closeness is a lapse, every lapse a risk`],
    ['Outlaw lovers', x => any(x.roles, ['partners_crime', 'killer_couple']) && x.romantic,
        () => `love and crime run together: every job is foreplay and every risk a promise, with the law one mistake behind them`],
    ['Falling for the target', x => any(x.roles, LAW) && x.romantic,
        () => `one of them is meant to catch, stop or end the other, and wanting them makes every move a betrayal of something`],
    ['Sin under the collar', x => any(x.roles, ['priest', 'pastor']) && x.romantic,
        () => `faith and want in the same body: confession, absolution and the same sin again, with God in the room`],
    ['Not pretending any more', x => x.roles.has('fake') && x.romantic,
        () => `the pretend relationship has stopped being pretend for at least one of them, and the act is now the safest place to hide it`],
    ['Falling for the arrangement', x => any(x.roles, ['arranged', 'convenience', 'betrothed']) && x.romantic,
        () => `a match made for other reasons keeps turning into something real, and neither wants to be the first to admit it`],
    ['Old habit', x => x.roles.has('exes') && x.romantic,
        () => `they know each other's bodies and buttons from before, and falling back is easier than either will admit`],
    ['Marriage gone wrong', x => any(x.roles, ['married', 'engaged']) && any(x.groups, ['toxic', 'distance', 'captor']),
        () => `the vows are still there and the life around them still has to be lived: the house, the dinners, the faces in public, while the marriage itself sours`],
    ['Bought and paid for', x => any(x.roles, ['kept', 'patron', 'debtor', 'landlord']) && any(x.groups, ['power', 'captor', 'heat']),
        () => `money sits under everything they do: who pays, who owes, and what the one who pays thinks that buys`],
    ['Running an asset', x => any(x.roles, ['handler', 'informant', 'cult']) && any(x.groups, ['mind', 'secret', 'power']),
        () => `one of them is being worked: every kindness a technique, every confidence logged, and the worked one may know it`],
    ['Blood is thicker', x => x.family && any(x.groups, ['power', 'captor', 'toxic', 'mind']),
        () => `the family tie means neither can simply walk away: blood, a shared name and everyone who'd ask questions keep them in the same house`],
    ['Family rivals', x => x.family && x.groups.has('allies'),
        () => `old family rivalry with teeth: every win counted against a lifetime of comparisons`],
];
const ROMANTIC_GROUPS = ['romance', 'heat'];
// Up to two combos for these layers, most specific first. No romantic combo ever fires for a family role.
export function layerCombos({ roles = [], groups = [], natures = [], m = {}, n = 'one', u = 'the other' } = {}) {
    const r = new Set(roles), family = any(r, FAMILY_ROLES);
    const x = { roles: r, groups: new Set(groups.filter(Boolean)), natures: new Set(natures), m, family };
    x.romantic = !family && (any(x.groups, ROMANTIC_GROUPS) || any(r, LOVER_ROLES) || (m.r ?? 0) >= 40 || (m.lu ?? m.ds ?? 0) >= 50);
    return COMBOS.filter(([, test]) => { try { return test(x); } catch { return false; } })
        .slice(0, 2).map(([name, , text]) => ({ name, line: text(n, u) }));
}
