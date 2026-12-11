// 5.1.32: what meets what. The story's own prose (the reply, and the player's message) resolving needs, body facts and
// need-like feelings: someone eats and isn't hungry any more, a massage eases the ache, a tickle ends the boredom, a
// bath washes the sweat off, untying her takes the ropes off. One table (ACTS) says, for each kind of act, which
// needs it fills, which facts it ends or eases, and which feelings it relieves.
//
// Who it happens to: the doer for eating, sleeping or laughing ("he eats"); the one it's done to for care ("she
// massages his back", "he unties her", "he feeds her"); both for shared things ("they talk for hours", "she hugs
// him"). In the player's own message, I / me / my is her character.
// Never counted: speech in quotes, questions, plans and wishes ("he's going to eat", "she wants a bath"), refusals and
// negatives ("he doesn't eat", "she can't sleep", "pushes the plate away"), and figures of speech ("drinks her in",
// "eats her up", "dries her tears", "warms to her", "plays her like a fiddle"). Pure: no SillyTavern.

// ---- The acts ----
// re: the act, on lowercased text with straight apostrophes. who: 'subj' (the doer), 'obj' (the one it's done to),
// 'self' (the one it's done to when named, else the doer: "washes her" / "washes up"), 'pair' (the doer and the one
// with them). bad: figures of speech, tested on the text from the act on. need: { id: { set } | { add, cap } }.
// off: facts it ends. ease: facts it eases (half the time left the first time, gone the second). relieves: need-like
// feelings it relieves, k 1 ends it, less takes off about 40 x k. Function forms get the matched text.
const W = '(?:him|her|me|them|us|you)';
const POS = '(?:his|her|my|their|your|our)';
const SELFW = '(?:himself|herself|myself|themselves|yourself|ourselves)';
const FOOD = '(?:food|cooking|share|portion|supper|dinner|lunch|breakfast|soup|stew|sandwich|toast|meal|bread|cake|pie|leftovers|plate|porridge|broth|eggs?|bacon|steak|roast|chips|fries|biscuits?|cookies?|apple|orange|fruit)';
const BODYP = '(?:words|heart|mouth|lips?|neck|skin|body|throat|pussy|cunt|cock|ear|tongue|thighs?|breasts?|nipples?|fingers?|shoulder)';
const SNACK = /^\S+(?:\s+\S+){0,3}?\s+(?:a bite|a few bites|a mouthful|a spoonful|a biscuit|a cookie|an apple|a piece of|some chocolate|a sweet|a cracker|crisps|a handful|a little|a few)\b/;
const PAINFACTS = ['aching', 'headache', 'migraine', 'cramps'];
const EASEFACTS = ['sore', 'sore_after_sex', 'hungover', 'exerted', 'limping', 'sprained_ankle'];
const AROUSAL = ['horny', 'heated', 'desperate_for_it', 'sexually_frustrated', 'teased_to_breaking', 'craving', 'starved_for_them', 'touchy', 'pent_up'];
const TIRED = ['sleepy', 'tired', 'run_down', 'exhausted_to_the_bone', 'adrenaline_crash', 'grief_tired', 'sluggish'];
const r = (s, k) => Object.fromEntries(s.map(id => [id, k]));

export const ACTS = [
    { id: 'meal', who: 'subj',
        re: /\b(?:eats?|eating|ate|(?:has|have|had|'ve|'s) eaten|dines?|dined|dining|feasts?|feasted|wolf(?:s|ed)? down|wolfs|wolfed|devour(?:s|ed|ing)?|bolts? down|bolted down|clears? (?:his|her|my|their|your|the) plate|cleaned (?:his|her|my|their|your|the) plate|finish(?:es|ed)? (?:off )?(?:his|her|my|their|your|the) (?:plate|meal|supper|dinner|lunch|breakfast|food|stew|soup|sandwich|bowl|portion)|(?:has|had|have) (?:(?:his|her|my|their|your|a|some) )?(?:supper|dinner|lunch|breakfast|meal)|(?:is|was|gets?|got|being) (?:spoon-?)?fed\b)/,
        bad: new RegExp(`^(?:eats?|eating|ate|eaten|devour\\w*)\\s+(?:${W}\\b(?!\\s+${FOOD})|(?:away|at|out|crow|dirt|alive|humble pie|${POS} (?:${BODYP}|heart out)|(?:his|her|my|your) words)\\b)|^(?:eats?|ate|eaten) (?:${W} )?(?:up|out|alive)\\b|^devour\\w* (?:${POS} |${W}\\b)(?!\\s*${FOOD})|^(?:is|was|gets?|got|being) fed up\\b`),
        need: m => SNACK.test(m) ? { hunger: { add: 25 } } : { hunger: { set: 90 } },
        off: m => SNACK.test(m) ? [] : ['hungry', 'starving'], relieves: r(['hangry'], 1) },
    { id: 'feed', who: 'obj',
        re: new RegExp(`\\b(?:(?:spoon-?)?feeds?|(?:spoon-?)?fed|feeding|spoons? (?:soup|broth|food|porridge|stew|it|some) into) ${W}\\b|\\bspoons? (?:soup|broth|food|porridge|stew|it|some) into ${POS} mouth`),
        bad: new RegExp(`^(?:\\S+ ){1,2}(?:lies|a line|lines|information|bullshit|${POS} (?:ego|habit|fear|anger|need|addiction))\\b|^feeds? (?:on|off)\\b`),
        need: { hunger: { set: 85 } }, off: ['hungry', 'starving'], relieves: r(['hangry'], 1) },
    { id: 'snack', who: 'subj',
        re: /\b(?:takes? a bite|took a bite|snacks? on|snacked on|munch(?:es|ed)? (?:on )?(?:a |some |the )?(?:biscuit|cookie|apple|toast|crisps|chips|sandwich|bread|cracker|chocolate))/,
        bad: new RegExp(`^(?:takes?|took) a bite (?:of|out of|from) (?:${POS} |${W}\\b)`),
        need: { hunger: { add: 25 } }, off: [], relieves: r(['hangry'], 0.5) },
    { id: 'drink', who: 'subj',
        re: /\b(?:drinks?|drank|drinking|gulps?|gulped|gulping|sips?|sipped|sipping|swallows?|swallowed|downs?|downed|nurses?|nursed) (?:down |back |deeply (?:from |of )?|greedily (?:from )?|from )?(?:(?:a|the|some|his|her|my|their|your|another|half|half of|the rest of|it|all of|all) )*(?:(?:glass|cup|mug|bottle|tin|canteen|flask|jug|sip|mouthful|swallow|pint|beaker|tumbler)s? (?:of )?)?(?:(?:cold|hot|warm|iced|sweet|black|fresh|clean|tap|weak|strong) )?(?:water|milk|tea|coffee|cocoa|juice|lemonade|squash|broth|soup|soda|pop|cola|coke|orange|horlicks|ovaltine|bovril)\b|\b(?:drinks?|drank) (?:thirstily|deeply|greedily|it down|it all|the lot)/,
        need: m => /coffee|tea\b/.test(m) ? { hunger: { add: 10 }, energy: { add: 8 } } : { hunger: { add: 10 } },
        off: ['thirsty', 'dehydrated'], relieves: m => /coffee|tea\b/.test(m) ? r(['sleepy', 'sluggish'], 0.4) : {} },
    { id: 'give_drink', who: 'obj',
        re: new RegExp(`\\b(?:holds?|held|tips?|tipped|presses?|pressed|lifts?|lifted|brings?|brought) (?:a |the )?(?:cup|glass|mug|canteen|bottle|straw|flask|spoon|ladle)(?: of \\w+)? to ${POS} (?:lips|mouth)|\\bgives? ${W} (?:a )?(?:drink|sip|glass|cup|mug|mouthful) of (?:water|milk|tea|juice|broth|lemonade|cocoa)`),
        need: { hunger: { add: 10 } }, off: ['thirsty', 'dehydrated'], relieves: {} },
    { id: 'sleep', who: 'subj',
        re: /\b(?:(?:sleeps?|slept) (?:through the night|till|until|all night|for hours|soundly|deeply|like (?:the dead|a log|a baby|a stone|a rock)|the night|in late|late|well|properly|at last)|(?:a |good |full |long |proper |decent )*night'?s sleep|wakes?(?: up)? (?:rested|refreshed|well[- ]rested|after (?:a |the )?(?:long |good |full |proper )?(?:night|sleep))|woke(?: up)? (?:rested|refreshed|well[- ]rested)|(?:has|have|had|'ve) slept|slept\b(?! with))/,
        need: { energy: { set: 90 } }, off: ['up_all_night', 'spent', 'lazy_morning'], relieves: r(TIRED, 1) },
    { id: 'nap', who: 'subj',
        re: /\b(?:(?:falls?|fell|falling|drifts?|drifted|drifting|nods?|nodded|nodding) (?:off|asleep|back to sleep)|dozes?(?: off)?|dozed|dozing|naps?|napped|napping|catnaps?|forty winks|(?:is|was|lies|lay|lying|curled up|sound|fast|half) asleep|sleeps?\b(?! with| around| on it)|sleeping\b(?! with| around| pills| draught))/,
        bad: /^(?:sleep\w*|asleep) (?:with|around|on it)\b|^(?:sleep|sleeping) (?:pills?|draught|powder|tablets?)/,
        need: { energy: { add: 30 } }, off: ['spent'], relieves: r(TIRED, 0.5) },
    { id: 'rest', who: 'subj',
        re: /\b(?:lies (?:down|back)|lie (?:down|back)|lay (?:down|back)|lying (?:down|back)|sits? down|sat down|sinks? (?:down )?(?:into|onto) (?:a |the |his |her |my |their )?(?:chair|armchair|sofa|couch|settee|bed|bath|pillows?|cushions?)|sank (?:down )?(?:into|onto) (?:a |the |his |her |my |their )?(?:chair|armchair|sofa|couch|settee|bed|bath|pillows?|cushions?)|puts? (?:his|her|my|their) feet up|rests? (?:(?:his|her|my|their) (?:eyes|head|feet|legs)|for a (?:while|moment|bit|minute)|up\b)|(?:rested|resting) (?:(?:his|her|my|their) (?:eyes|head|feet)|for a (?:while|moment|bit)|up\b)|(?:gets?|got|getting|has|had|having) (?:some |a )?rest\b|takes? a (?:break|breather|rest|seat)|took a (?:break|breather|rest|seat)|settles? (?:into|back|in|down)|settled (?:into|back|in|down)|curls? up|curled up|in (?:the |his |her |my |their )?bed\b|under the (?:duvet|covers|blankets?|quilt|sheets|eiderdown))/,
        bad: /^(?:rest\w*) (?:(?:his|her|my|their|a|the) (?:hand|palm|fingers?|arm|gaze|chin|elbow|foot|boot|thumb|weight|case)|on (?:his|her|my) laurels|assured|of)\b/,
        need: { energy: { add: 10 }, comfort: { add: 10, cap: 85 } }, off: [], relieves: r(['sluggish', 'run_down'], 0.3), eases: true },
    { id: 'toilet', who: 'self',
        re: new RegExp(`\\b(?:(?:uses?|used|using) the (?:toilet|lavatory|loo|bathroom|w\\.?c\\.?|outhouse|latrine|chamber pot|bucket|facilities|privy|john|head)|relieves? ${SELFW}|relieved ${SELFW}|(?:pees|peed|wees|urinates?|urinated)\\b|(?:goes|went|gone|nips?|nipped|hurries|hurried|runs?|ran) (?:off )?to the (?:toilet|lavatory|loo|bathroom|outhouse|privy|gents|ladies)|lets? ${W} (?:use|go to) the (?:toilet|bathroom|loo|lavatory|bucket|outhouse))`),
        need: { bladder: { set: 95 } }, off: ['needs_toilet'], relieves: {} },
    { id: 'bathe', who: 'self',
        re: new RegExp(`\\b(?:(?:takes?|took|has|had|having|taking) (?:a |her |his |my |their )?(?:hot |warm |long |quick |cold |proper )?(?:bath|shower|soak|wash)|(?:bathes?|bathed|bathing|showers?|showered|showering)\\b|washes? (?:all over|${SELFW}|${W}\\b(?! (?:with|in) (?:his|her|my) (?:eyes|gaze)))|washed (?:all over|${SELFW}|${W}\\b)|scrubs? (?:${SELFW}|${W}|${POS} (?:skin|body|back)) |scrubbed (?:${SELFW}|${W}) |sponge[- ]bath|(?:is|was|gets?|got|being) (?:bathed|washed|scrubbed|hosed down)|gets? clean|got clean|cleans? (?:${SELFW}|${W}) up|cleaned (?:${SELFW}|${W}) up)`),
        bad: new RegExp(`^(?:shower\\w*|bath\\w*) (?:${W} )?(?:with|in) (?!(?:the|a|hot|warm|cold) (?:water|bath|tub))|^bath\\w* in (?:light|moonlight|sunlight|glow|blood|shadow|sweat)|^washes? over\\b|^washed over\\b|^showers? (?:of|fall|fell|pass|passed|outside|later|overnight|today|drum|patter)\\b|^bathing (?:suit|costume|cap|beauty)\\b`),
        need: { hygiene: { set: 90 }, comfort: { add: 10, cap: 90 } }, off: ['dirty', 'sweaty', 'smells_of_sex', 'sticky_with_come', 'blood_spattered', 'mascara_running', 'lipstick_smeared', 'tear_stained', 'bedroom_wet'], relieves: {} },
    { id: 'wash_bit', who: 'self',
        re: new RegExp(`\\b(?:washes? ${POS} (?:face|hands|hair|neck|feet|mouth)|washed ${POS} (?:face|hands|hair|neck|feet|mouth)|wipes? (?:off |away |down |clean )?(?:the |${POS} )?(?:blood|sweat|grime|dirt|mess|come|cum|tears|makeup|lipstick|mascara|sick|vomit|face|mouth|hands|thighs)|wiped (?:off |away |down |clean )?(?:the |${POS} )?(?:blood|sweat|grime|dirt|mess|come|cum|tears|makeup|lipstick|mascara|sick|vomit|face|mouth|hands|thighs)|wipes? ${W} (?:clean|down|off)|wiped ${W} (?:clean|down|off)|freshens? up|freshened up|brushes? ${POS} teeth|brushed ${POS} teeth|splash(?:es|ed)? (?:cold )?water on ${POS} face|cleans? (?:the |${POS} )?(?:blood|mess|come|cum|sick|vomit) (?:off|from|away|up))`),
        bad: new RegExp(`^wip\\w* (?:the |${POS} )?(?:tears|eyes)\\b(?! clean)|^wip\\w* (?:that |the )?(?:smile|smirk|look) `),
        need: { hygiene: { add: 25, cap: 85 } },
        off: m => [...(/blood/.test(m) ? ['blood_spattered'] : []), ...(/come|cum|mess|thighs/.test(m) ? ['sticky_with_come'] : []), ...(/sweat|face/.test(m) ? ['sweaty'] : []), ...(/tears|face|makeup|mascara/.test(m) ? ['tear_stained', 'mascara_running'] : []), ...(/lipstick|mouth|makeup/.test(m) ? ['lipstick_smeared'] : [])], relieves: {} },
    { id: 'dry', who: 'self',
        re: new RegExp(`\\b(?:(?:dries|dried|drying|dry) (?:off|down|out|${SELFW}|${W}\\b|${POS} (?:hair|body|skin|face|hands|feet|legs))|towels? (?:off|down|${SELFW}|${W}\\b|${POS} (?:hair|body|skin|face))|towell?ed (?:off|down|${SELFW}|${W}\\b|${POS} (?:hair|body|skin|face))|pats? (?:${W}|${SELFW}) dry|patted (?:${W}|${SELFW}) dry|changes? (?:into (?:dry|clean|fresh)|out of (?:${POS} |the )?(?:wet|soaked|damp|sodden))|changed (?:into (?:dry|clean|fresh)|out of (?:${POS} |the )?(?:wet|soaked|damp|sodden))|(?:in|into) dry clothes|(?:is|was|gets?|got) dry\\b)`),
        bad: new RegExp(`^(?:dr\\w+|towel\\w*) (?:${POS} )?(?:tears|eyes)\\b|^dr\\w+ up\\b`),
        need: { comfort: { add: 20, cap: 85 } }, off: ['wet', 'soaked', 'wet_hair'], relieves: {} },
    { id: 'warm', who: 'self',
        re: new RegExp(`\\b(?:warms? (?:up|${W}|${SELFW}|${POS} (?:hands|feet|fingers|toes|body))|warmed (?:up|through|${W}|${SELFW}|${POS} (?:hands|feet|fingers|toes))|warming (?:up|${W}|${SELFW}|${POS} (?:hands|feet|fingers|toes))|(?:wraps?|wrapped|wrapping|tucks?|tucked|bundles?|bundled|drapes?|draped|swaddles?|swaddled|cocoons?|cocooned)\\b[^.;]{0,30}?\\b(?:blankets?|coat|quilt|eiderdown|shawl|cardigan|jacket|duvet|throw|rug|towel|dressing gown|robe)|(?:by|in front of|near|beside|at) the (?:fire|stove|radiator|heater|hearth|range|fireplace|grate)|under the (?:covers|blankets?|duvet|quilt|eiderdown|sheets)|hot[- ]water bottle|(?:stops?|stopped) shivering|thaw(?:s|ed|ing)?\\b|(?:a |the |some |his |her |my )?(?:hot|warm) (?:drink|tea|cocoa|milk|bath|soup|broth|toddy|shower|water bottle|compress))`),
        bad: new RegExp(`^warm\\w* (?:up )?to (?:${W}|the idea)\\b|^warm\\w* up (?:to|the (?:car|engine|crowd))\\b|^thaw\\w* (?:between|toward|towards)\\b`),
        need: { comfort: { add: 25, cap: 85 } }, off: ['cold'], relieves: {}, eases: true },
    { id: 'cool', who: 'self',
        re: new RegExp(`\\b(?:(?:cools?|cooled|cooling) (?:down|off|${W}|${SELFW})|(?:opens?|opened) (?:a|the) window|fans? (?:${W}|${SELFW}|${POS} face)|fanned (?:${W}|${SELFW}|${POS} face)|(?:a |the )?(?:cold|cool) (?:water|cloth|compress|flannel|drink|bath|shower|towel)|(?:takes?|took|shrugs?|shrugged|peels?|peeled|sheds?) (?:off )?${POS} (?:coat|jacket|jumper|sweater|cardigan|overcoat)(?: off)?)`),
        bad: /^cool\w* (?:down|off) (?:toward|on|about)\b/,
        need: { comfort: { add: 15, cap: 85 } }, off: ['hot'], relieves: {} },
    { id: 'dress', who: 'self',
        re: new RegExp(`\\b(?:gets? dressed|got dressed|getting dressed|dresses (?:${W}|${SELFW}|quickly|again|slowly|in silence|hurriedly)|dressed (?:${W}|${SELFW}|quickly|again|slowly|hurriedly|now)\\b|(?:puts?|pulls?|pulled|slips?|slipped|tugs?|tugged|shrugs?|shrugged) ${POS} (?:clothes|dress|shirt|trousers|slacks|skirt|blouse|underwear|knickers|slip|stockings|jeans|pants|nightdress|nightgown|pyjamas|pajamas|robe|dressing gown|jumper|sweater) (?:back )?on\\b|(?:pulls?|pulled|slips?|slipped|tugs?|tugged|puts?) (?:on|back on) (?:${POS} |a |the |some )(?:clothes|dress|shirt|trousers|slacks|skirt|blouse|underwear|knickers|slip|jeans|pants|nightdress|nightgown|pyjamas|pajamas|robe|dressing gown|jumper|sweater)|buttons? (?:up|${POS} (?:shirt|blouse|dress|coat|cardigan))|buttoned (?:up|${POS} (?:shirt|blouse|dress|coat))|zips? (?:up )?${POS} (?:dress|skirt|trousers|jeans)|(?:fully|properly|decently) dressed)`),
        bad: new RegExp(`^dress\\w* (?:in|up|as|for|down|to kill)\\b|^dress\\w* (?:the|${POS}) (?:wound|cut|burn|injury|bandage|gash)\\b|^button\\w* up (?:${POS} )?(?:feelings|emotions)\\b`),
        need: {}, off: ['undressed', 'half_dressed', 'in_a_towel'], relieves: {} },
    { id: 'untie', who: 'self',
        re: new RegExp(`\\b(?:unties?|untied|untying|unbinds?|unbound|unbinding|unstraps?|unstrapped|unchains?|unchained|unshackles?|unshackled|uncuffs?|uncuffed|ungags?|ungagged|unclips? (?:the )?(?:leash|lead)|unbuckles? (?:the |${POS} )?(?:straps?|restraints?|cuffs?|collar)|unbuckled (?:the |${POS} )?(?:straps?|restraints?|cuffs?|collar)|cuts? (?:through )?(?:the |${POS} )?(?:ropes?|bonds|ties|zip ?ties|cords?|tape|restraints?)|(?:frees?|freed|releases?|released) (?:${W} from|${POS} (?:wrists|hands|ankles|arms|legs|mouth|eyes))|(?:loosens?|loosened|undoes|undid|unknots?|removes?|removed|takes? off|took off|pulls? off|pulled off|slips? off|slipped off|unlocks?|unlocked|unfastens?|unfastened) (?:the |${POS} )?(?:ropes?|restraints?|straps?|bonds|ties|knots|shackles|chains|cuffs|handcuffs|manacles|leash|lead|collar|gag|blindfold|tape)|(?:ropes?|restraints?|straps?|cuffs|handcuffs|shackles|chains|bonds|gag|blindfold|collar|leash) (?:come|came|fall|fell|drop|dropped|slip|slipped|slide|slid) (?:off|away|free|loose)|slips? (?:free|loose|out of (?:the |${POS} )?(?:ropes?|restraints?|cuffs|bonds|knots))|slipped (?:free|loose)|lets? ${W} up\\b|let ${W} up\\b)`),
        bad: new RegExp(`^(?:frees?|freed|releases?|released) ${W} from (?:the |${POS} )?(?:kiss|hug|embrace|grip|gaze|stare|hold|arms)\\b|^(?:takes?|took|pulls?|pulled|slips?|slipped) off (?:the |${POS} )?(?:collar) of\\b`),
        need: { comfort: { set: 70 } },
        off: m => { const out = []; if (/cuff|manacle/.test(m)) out.push('handcuffed'); if (/gag/.test(m)) out.push('gagged'); if (/blindfold/.test(m)) out.push('blindfolded'); if (/leash|lead\b/.test(m)) out.push('leashed'); if (/collar/.test(m)) out.push('collared'); if (/lets? \w+ up|let \w+ up/.test(m)) out.push('pinned');
            return out.length ? out : ['restrained', 'tied_to_the_bed', 'pinned', 'handcuffed']; }, relieves: {} },
    { id: 'painkiller', who: 'self',
        re: new RegExp(`\\b(?:(?:takes?|took|swallows?|swallowed|downs?|downed|pops?|popped|chews?|chewed|dissolves?|dissolved|gives? ${W}|gave ${W}|hands? ${W}|handed ${W}|injects? ${W} with|injected ${W} with|is given|was given)\\b[^.;]{0,25}?\\b(?:aspirins?|painkillers?|pain ?killers?|codeine|morphine|paracetamol|tylenol|ibuprofen|anadin|bayer|headache powders?|bromo|alka-?seltzer|laudanum|miltown|something for the (?:pain|headache|ache)|something for ${POS} (?:head|back|pain|stomach))|(?:the |${POS} )?(?:pain|ache|headache|migraine|cramps?|throbbing|soreness) (?:eases|eased|easing|fades|faded|fading|lets up|let up|is gone|was gone|goes|went|subsides|subsided|dulls|dulled|recedes|receded|lifts|lifted|ebbs|ebbed|passes|passed|settles|settled))`),
        need: { comfort: { set: 75 } }, off: PAINFACTS, ease: EASEFACTS, relieves: {} },
    { id: 'massage', who: 'self',
        re: new RegExp(`\\b(?:massag(?:e|es|ed|ing)|(?:rubs?|rubbed|rubbing|kneads?|kneaded|kneading|presses? (?:his |her |my )?thumbs? into|works? (?:out )?the knots?(?: in| from| out of)?) (?:at )?(?:${POS} |the )(?:back|neck|shoulders?|feet|foot|temples|calves|calf|legs?|arms?|hands?|lower back|spine|scalp|head|thighs?|knots?|muscles?|sore \\w+|aching \\w+|stiff \\w+|ankle|knee|wrists?|hip|belly|stomach)|(?:back|foot|neck|shoulder) rub|(?:rubs?|rubbed|rubbing) (?:small |slow |gentle )?circles (?:on|into) (?:${POS}|the) (?:back|neck|shoulders?|temples|belly|stomach|hand|lower back))`),
        need: { comfort: { add: 30, cap: 85 } }, off: [], ease: [...PAINFACTS, ...EASEFACTS], relieves: r(['touch_starved'], 0.5), eases: true },
    { id: 'treat', who: 'self',
        re: new RegExp(`\\b(?:bandag(?:es|ed|ing|e)|stitch(?:es|ed|ing)? (?:up )?(?:${W}|${POS}|the)|sutur(?:es|ed|ing|e)|splints?|splinted|sets? (?:the |${POS} )(?:bone|arm|leg|wrist|finger|nose|shoulder)|set (?:the |${POS} )(?:bone|arm|leg|wrist|finger|nose|shoulder)|cleans? (?:and (?:dresses|bandages) )?(?:the |${POS} )(?:wound|cut|gash|graze|scrape|burn|bite|knee|hand|face)|cleaned (?:the |${POS} )(?:wound|cut|gash|graze|scrape|burn|bite)|dress(?:es|ed|ing)? (?:the |${POS} )(?:wound|cut|gash|burn|injury|hand|arm|leg|graze)|(?:dabs?|dabbed|applies?|applied|puts?|put|smears?|smeared) (?:some )?(?:iodine|antiseptic|ointment|salve|mercurochrome|gauze|a plaster|a bandage|witch hazel|calamine|arnica|dettol|tcp)|(?:presses?|pressed|holds?|held) (?:a |the |some )?(?:gauze|cloth|towel|handkerchief|rag|ice|ice pack|compress) (?:to|against|over|on) (?:the |${POS} )(?:wound|cut|nose|head|gash|cheek|eye|lip|bruise|ankle|wrist)|(?:gives?|gave) ${W} (?:penicillin|antibiotics?|an injection|a shot|medicine|a jab)|the bleeding (?:stops|stopped|slows|slowed|eases|eased)|${POS} (?:fever|temperature) (?:breaks|broke|is breaking|breaking|comes down|came down|drops|dropped))`),
        bad: /^(?:sets?|set) (?:the|his|her|my) (?:table|alarm)\b/,
        need: m => /fever|temperature/.test(m) ? { health: { add: 25, cap: 80 } } : { health: { add: 20, cap: 75 } },
        off: m => /fever|temperature/.test(m) ? ['fever'] : /bleed|gauze|bandag|stitch|sutur|dress|press|cloth|towel|handkerchief|rag/.test(m) ? ['bleeding', 'nosebleed'] : [], relieves: {} },
    { id: 'sober', who: 'subj',
        re: /\b(?:sobers? up|sobered up|sobering up|sleeps? (?:it|the drink|the booze|the wine) off|slept (?:it|the drink|the booze|the wine) off|(?:comes?|came|coming) down from|(?:the |his |her |my )?(?:high|buzz|drink|booze|drugs?|wine|whisk(?:e)?y|gin) (?:wears off|wore off|fades|faded|wearing off)|(?:is|was|now|stone[- ]cold) sober\b)/,
        bad: /^sober (?:look|thought|voice|tone|expression)/,
        need: {}, off: ['tipsy', 'drunk', 'blackout_drunk', 'high', 'stoned', 'crossfaded', 'sleeping_off_a_bender'], relieves: {} },
    { id: 'fix', who: 'subj',
        re: /\b(?:shoots? up|shot up|gets? (?:his|her|my) fix|got (?:his|her|my) fix|takes? a hit|took a hit|snorts? a line|snorted a line)/,
        need: { comfort: { add: 30, cap: 85 } }, off: ['needs_a_fix'], relieves: {} },
    { id: 'smoke', who: 'self',
        re: new RegExp(`\\b(?:lights?|lit|smokes?|smoked|smoking|drags? on|dragged on|draws? on|drew on|takes? a drag|took a drag|puffs? on|puffed on)\\b(?: up)? (?:a |the |${POS} |another |one of ${POS} )?(?:cigarettes?|cigs?|fags?|smokes?|cigars?|pipe|joint|reefer|woodbine|lucky|pall mall|chesterfield|camel)`),
        bad: /^(?:lights?|lit) (?:up )?(?:the|a) (?:fire|lamp|candle|stove|room)/,
        need: { comfort: { add: 15, cap: 85 } }, off: ['nicotine_craving'], relieves: {} },
    { id: 'disarm', who: 'self',
        re: new RegExp(`\\b(?:holsters?|holstered|holstering|(?:puts?|put|sets?|set|lays?|laid|slides?|slid|tucks?|tucked|places?|placed) (?:down |away )?(?:the|${POS}) (?:gun|revolver|pistol|rifle|shotgun|knife|blade|weapon|razor|scalpel|switchblade|bat|crowbar)\\b (?:down|away|aside|back)|(?:puts?|put|sets?|set|lays?|laid) (?:down|away|aside) (?:the|${POS}) (?:gun|revolver|pistol|rifle|shotgun|knife|blade|weapon|razor|scalpel|switchblade)|(?:lowers?|lowered|drops?|dropped|throws? down|threw down|tosses? aside|tossed aside|hands? over|handed over|surrenders?|surrendered|unloads?|unloaded|sheathes?|sheathed|pockets?|pocketed) (?:the|${POS}) (?:gun|revolver|pistol|rifle|shotgun|knife|blade|weapon|razor|scalpel|switchblade)|(?:is|was|gets?|got) disarmed|disarms? ${W}|disarmed ${W}|(?:takes?|took|wrests?|wrested|twists?|twisted|knocks?|knocked|prises?|prised|pries|pried) (?:the|${POS}) (?:gun|knife|weapon|pistol|revolver|blade|razor|scalpel) (?:from|out of|away from) ${W}\\b)`),
        need: {}, off: ['armed_now'], relieves: {} },
    { id: 'breath', who: 'self',
        re: new RegExp(`\\b(?:catch(?:es|ing)? ${POS} breath|caught ${POS} breath|${POS} (?:breathing|breath) (?:slows|slowed|evens|evened|steadies|steadied|settles|settled|calms|calmed|comes back)|(?:stops?|stopped|ceases?) (?:shaking|trembling|hyperventilating|panting|gasping)|${POS} (?:shaking|trembling) (?:stops|stopped|eases|eased|subsides|subsided)|hiccups? (?:stop|stopped|pass|passed|go away|went away))`),
        need: {}, off: m => /hiccup/.test(m) ? ['hiccups'] : /shak|trembl/.test(m) ? ['trembling'] : ['out_of_breath', 'hyperventilating'], relieves: {} },
    { id: 'talk', who: 'pair',
        re: new RegExp(`\\b(?:talk(?:s|ed|ing)? (?:for hours|late into the night|all night|until dawn|until morning|about everything|for a long time|for ages|properly)|(?:long|good|proper|real|quiet|late-night) (?:talk|conversation|chat)|(?:talks?|talked|talking|chats?|chatted|chatting|confides?|confided|opens? up|opened up|catches? up|caught up|gossips?|gossiped|reminisces?|reminisced|laughs?|laughed) (?:with|to) ${W}|(?:phones?|phoned|telephones?|telephoned|rings?|rang|visits?|visited|writes? to|wrote to) ${W}\\b|calls? ${W} (?:up|on the (?:tele)?phone|long[- ]distance)|(?:a |the |${POS} )?(?:letter|telegram|postcard|phone call|call|visit) (?:from|arrives|came|comes)|keeps? ${W} company|kept ${W} company|sits? (?:up )?with ${W}|sat (?:up )?with ${W}|stays? with ${W}|stayed with ${W}|spends? (?:the evening|the night|the day|the afternoon|time|hours) (?:with ${W}|together)|spent (?:the evening|the night|the day|the afternoon|time|hours) (?:with ${W}|together)|(?:dinner|supper|lunch|breakfast|tea) together|(?:eat|eats|ate|eating|dine|dined) together)`),
        need: m => /hours|late into|all night|until|everything|long|ages|evening|night|day|afternoon|properly|good|proper|real/.test(m) ? { social: { set: 85 } } : { social: { add: 25 } },
        off: [], relieves: m => /hours|late into|all night|until|everything|long|ages|evening|night|day|afternoon/.test(m) ? r(['lonely', 'lonely_in_a_crowd', 'left_behind'], 1) : r(['lonely', 'lonely_in_a_crowd', 'left_behind'], 0.5) },
    { id: 'touch', who: 'pair',
        re: new RegExp(`\\b(?:(?:hugs?|hugged|hugging|embraces?|embraced|embracing|cuddles?|cuddled|cuddling|snuggles?|snuggled|snuggling|nestles?|nestled|spoons?|spooned|spooning|cradles?|cradled|cradling|clings? to|clung to|holds?|held|holding|strokes?|stroked|stroking|kiss(?:es|ed|ing)?|nuzzles?|nuzzled) (?:${W}|each other|${POS} (?:hair|cheek|face|hand|back|head|forehead|temple|knuckles|jaw|neck|lips|mouth))|holds? (?:hands|${POS} hand)|held (?:hands|${POS} hand)|holding (?:hands|${POS} hand)|in ${POS} (?:arms|lap)|(?:curls?|curled|lies?|lay|lying|presses?|pressed|nestles?|nestled|leans?|leaned|leant) (?:up )?(?:against|beside|next to|into|close to) ${W}\\b|head (?:on|against) ${POS} (?:chest|shoulder|lap))`),
        bad: new RegExp(`^(?:hold\\w*|held) ${W} (?:down|still|back|up against|against the wall|by the (?:throat|hair|neck|wrists|arm)|at (?:gunpoint|knifepoint)|hostage|captive|prisoner|responsible|to (?:it|that|account)|gaze|eyes|stare|attention|interest|breath|tongue|wrists?|throat|jaw|chin|arm|head (?:back|down|still|under))\\b|^(?:hold\\w*|held) ${POS} (?:hand|hands) (?:down|still|behind|above|against|over)\\b|^(?:hold\\w*|held|stroke\\w*) ${POS} (?:jaw|neck) (?:hard|tight|still)\\b`),
        need: { social: { add: 25 }, comfort: { add: 10, cap: 85 } }, off: [],
        relieves: m => ({ touch_starved: 0.7, lonely: 0.4, wants_comfort: 0.5, desperate_closeness: 0.5, ...(/kiss/.test(m) ? { kiss_hungry: 1 } : {}) }) },
    { id: 'play', who: 'pair',
        re: new RegExp(`\\b(?:(?:plays?|played|playing) (?:a game|games|cards|chess|draughts|checkers|gin(?: rummy)?|rummy|poker|bridge|backgammon|dominoes|charades|scrabble|monopoly|cluedo|the piano|piano|the guitar|guitar|records?|music|a record|a song|tag|hide and seek|catch|pool|darts|snooker|tennis|golf|fetch|cribbage|patience|solitaire|with ${W}|with each other|with the (?:dog|cat|puppy|kitten))|tickl(?:es|ed|ing|e)|(?:jokes?|joked|joking|teases?|teased|teasing|banters?|bantered|bantering|flirts?|flirted|flirting)\\b|(?:laughs?|laughed|laughing|giggles?|giggled|giggling|chuckles?|chuckled|chuckling|cackles?|cackled)\\b|(?:dances?|danced|dancing)\\b|(?:listens?|listened|listening) to (?:the radio|the wireless|records?|music|a record|the gramophone|a song|the band|a programme|a program)|(?:watches?|watched|watching) (?:a film|a movie|the television|television|tv|the telly|the game|the match|a show|a picture|the pictures|a play)|(?:goes|went) (?:to the (?:pictures|cinema|movies|pub|fair|park|beach|dance|races|seaside|zoo|theatre|theater|drive-in)|dancing|for a (?:walk|drive|swim|ride|spin|stroll))|(?:reads?|reading) (?:a |his |her |my |the )?(?:book|novel|paper|newspaper|magazine|comic|paperback|story)|(?:does|did|doing|finishes|finished) (?:a |the )?(?:crossword|puzzle|jigsaw)|picnic|(?:having|has|had|have) (?:fun|a good time|a laugh|a ball|a wonderful time|the time of)|(?:sings?|sang|singing|hums?|hummed|humming) (?:along|together|to (?:the|a) (?:song|record|radio))|builds? a snowman|snowball fight|pillow fight|plays? (?:the fool|a prank|pranks)|(?:paints?|painted|painting|sketches?|sketched|sketching|draws?|drew) (?:a |the |${POS} )?(?:picture|portrait|landscape|sketch))`),
        bad: new RegExp(`^(?:laugh\\w*|chuckl\\w*|giggl\\w*|cackl\\w*) (?:bitterly|coldly|humou?rlessly|without (?:humou?r|warmth|mirth|joy)|darkly|cruelly|nervously|shakily|hollowly|mirthlessly|weakly|thinly|softly to cover|at ${W}\\b|off\\b)|^play\\w* (?:with fire|${W} like|dumb|along|nice|dead|innocent|the (?:part|role|victim|martyr|fool|game)|games with|for time|it (?:cool|safe|down|off))|^(?:teas\\w*|jok\\w*) (?:about|that)\\b(?! \\w+ing)|^danc\\w* (?:around|round) (?:the (?:question|subject|topic|issue)|it)\\b|^danc\\w* with death\\b`),
        need: m => /until|hard|wonderful|ball|time of|good time/.test(m) ? { fun: { set: 85 }, social: { add: 10 } } : { fun: { add: 30 }, social: { add: 10 } },
        off: [], relieves: m => /tickl|laugh|giggl|chuckl|game|cards|chess|danc|fun|good time|ball|play/.test(m) ? r(['bored', 'restless', 'apathetic'], 0.8) : r(['bored', 'restless'], 0.5) },
    { id: 'soothe', who: 'self',
        re: new RegExp(`\\b(?:(?:soothes?|soothed|soothing|comforts?|comforted|comforting|reassures?|reassured|reassuring|consoles?|consoled|consoling|calms?|calmed|settles?|settled|shushes|shushed|hushes|hushed) ${W}\\b|(?:rocks?|rocked|rocking) ${W}\\b|tucks? ${W} in|tucked ${W} in|(?:cries|cried|crying|sobs|sobbed|sobbing|weeps|wept|weeping) (?:into|on|against) ${POS} (?:chest|shoulder|shirt|neck|arms|lap|coat)|cries? (?:it out|${SELFW} out|${SELFW} to sleep)|cried (?:it out|${SELFW} out|${SELFW} to sleep)|(?:a |her |his |my )?good cry|lets? it (?:all )?out|let it (?:all )?out)`),
        need: { comfort: { add: 20, cap: 85 }, social: { add: 15 } }, off: [], relieves: { wants_comfort: 1, separation_anxiety: 0.5, reassurance_loop: 0.5, lonely: 0.3 }, calms: true },
    { id: 'climax', who: 'subj', sex: true,
        re: /\b(?:(?:comes?|came|coming)(?= hard| undone| apart| again| inside(?! the| a | an )| all over (?:him|her|me|his|my)| around (?:him|his|her|me|my)| for (?:him|her|me) (?:again|hard|at last|finally)|\s*[.!;]|\s*$| with a (?:cry|moan|groan|gasp|shout|shudder|sob|whimper|grunt))|climax(?:es|ed|ing)?|orgasm(?:s|ed|ing)?|(?:reach(?:es|ed)?|finds?|found) (?:his|her|my|their) (?:peak|climax|release)|(?:tips?|tipped|goes|went|falls?|fell|topples?|toppled) over the edge|spills? (?:himself |inside |into )|spilled (?:himself |inside |into )|empties himself|emptied himself|shatters? (?:around|beneath|under)|shattered (?:around|beneath|under)|finish(?:es|ed)? (?:inside|in (?:her|him|me|his|her|my) (?:mouth|hand)|on (?:her|him|me|his|her|my) (?:stomach|back|chest|face)))/,
        need: { fun: { add: 20 } }, off: ['edged', 'bedroom_hard'], relieves: r(AROUSAL, 1), calms: true },
    { id: 'make_climax', who: 'obj', sex: true,
        re: new RegExp(`\\b(?:makes?|made|making|brings?|brought|bringing|gets?|got|drives?|drove|tips?|tipped|pushes?|pushed) ${W} (?:to (?:climax|orgasm|the edge and over)|over the edge|come\\b|climax\\b|finish\\b)`),
        need: { fun: { add: 20 } }, off: ['edged', 'bedroom_hard'], relieves: r(AROUSAL, 1), calms: true },
    { id: 'arrive', who: 'subj', arrive: true,
        re: /\b(?:(?:comes?|came|gets?|got|walks?|walked|is|was|arrives?|arrived) (?:back )?home|(?:returns?|returned|arrives?|arrived|walks? (?:back )?in(?:to)?|walked (?:back )?in(?:to)?|comes? (?:back )?in(?:to)?|came (?:back )?in(?:to)?|comes? back|came back|turns? up|turned up|shows? up|showed up|reappears?|reappeared|is back|was back|is home|reunit(?:es|ed|ing))\b)/,
        need: {}, off: [], relieves: {} },
    { id: 'praise', who: 'obj',
        re: new RegExp(`\\b(?:(?:praises?|praised|praising|compliments?|complimented|complimenting|thanks?|thanked|thanking|commends?|commended) ${W}\\b|pats? ${W} on the (?:head|back|shoulder)|patted ${W} on the (?:head|back|shoulder)|(?:tells?|told) ${W} (?:he|she|i|they)(?:'s| is| was|'m| am| are| were)? (?:good|clever|beautiful|wonderful|perfect|brilliant|doing (?:well|so well|good)|lovely|pretty|handsome|right|safe|loved))`),
        need: {}, off: [], relieves: { desperate_for_approval: 0.7, wants_praise: 1 } },
];
// A cheap first look for each act (plain words it can't do without), so a long chat folds quickly.
const KEYS = {
    meal: /eat|\bate\b|din|feast|wolf|devour|bolt|plate|supper|dinner|lunch|breakfast|meal|fed\b/, feed: /feed|fed\b|spoon/, snack: /bite|snack|munch/,
    drink: /water|milk|tea\b|coffee|cocoa|juice|lemonade|squash|broth|soup|soda|pop\b|cola|coke|orange|horlicks|ovaltine|bovril|drinks|drank/,
    give_drink: /cup|glass|mug|canteen|bottle|straw|flask|spoon|ladle/, sleep: /sleep|slept|woke|wake/, nap: /sleep|asleep|doz|nap|nod|drift|forty winks|fell|fall/,
    rest: /lie|lay|lying|sit|sat\b|sank|sink|feet up|rest|break|breather|seat|settle|curl|bed\b|duvet|covers|blanket|quilt|sheets|eiderdown/,
    toilet: /toilet|lavator|loo\b|bathroom|w\.?c|outhouse|latrine|chamber pot|bucket|facilities|privy|john|head\b|reliev|pee|wee|urinat|gents|ladies/,
    bathe: /bath|shower|wash|scrub|sponge|hosed|clean|soak/, wash_bit: /wash|wipe|fresh|brush|splash|clean/, dry: /dr[iy]|towel|pat|chang/,
    warm: /warm|wrap|tuck|bundl|drap|swaddl|cocoon|fire|stove|radiator|heater|hearth|range|grate|covers|blanket|duvet|quilt|eiderdown|sheets|hot|shiver|thaw/,
    cool: /cool|window|fan|cold|coat|jacket|jumper|sweater|cardigan/, dress: /dress|cloth|shirt|trousers|slacks|skirt|blouse|underwear|knickers|slip|stockings|jeans|pants|gown|pyjama|pajama|robe|jumper|sweater|button|zip/,
    untie: /unt|unb|unst|unch|unsh|uncu|unga|uncl|rope|bond|ties|cord|tape|restrain|free|releas|loos|undo|undid|unkn|remov|unlo|unfa|strap|cuff|shack|chain|gag|blindf|collar|leash|lead|slip|let/,
    painkiller: /aspirin|painkill|killer|codeine|morphine|paracetamol|tylenol|ibuprofen|anadin|bayer|powder|bromo|seltzer|laudanum|miltown|something for|pain|ache|migraine|cramp|throb|sore/,
    massage: /massag|rub|knead|knot|thumb/, treat: /bandag|stitch|sutur|splint|\bset|wound|cut|gash|graze|scrape|burn|bite|iodine|antiseptic|ointment|salve|mercurochrome|gauze|plaster|hazel|calamine|arnica|dettol|tcp|compress|ice|penicillin|antibiotic|injection|shot|medicine|jab|bleeding|fever|temperature|clean/,
    sober: /sober|sleep|slept|down from|wear|wore|fad/, fix: /shoot|shot up|fix|hit|line/, smoke: /cig|fag|smoke|cigar|pipe|joint|reefer|woodbine|lucky|pall mall|chesterfield|camel|drag|puff/,
    disarm: /gun|revolver|pistol|rifle|shotgun|knife|blade|weapon|razor|scalpel|switchblade|\bbat\b|crowbar|holster|disarm/, breath: /breath|shak|trembl|hyperventil|pant|gasp|hiccup/,
    talk: /talk|conversation|chat|confid|open|catch|caught|gossip|reminisc|laugh|phone|telephon|ring|rang|visit|wrote|write|call|letter|telegram|postcard|company|sit|sat|stay|spen[dt]|together/,
    touch: /hug|embrac|cuddl|snuggl|nestl|spoon|cradl|cling|clung|hold|held|strok|kiss|nuzzl|hand|arms|lap|curl|lie|lay|lying|press|lean|head/,
    play: /play|tickl|jok|teas|banter|flirt|laugh|giggl|chuckl|cackl|danc|listen|watch|goes|went|read|crossword|puzzle|jigsaw|picnic|fun|good time|ball|sing|sang|hum|snow|pillow|paint|sketch|draw|drew|prank|fool/,
    soothe: /sooth|comfort|reassur|consol|calm|settl|shush|hush|rock|tuck|cri|sob|wept|weep|good cry|let it/, climax: /come|came|coming|climax|orgasm|peak|release|edge|spill|empt|shatter|finish/,
    make_climax: /come|climax|orgasm|edge|finish/, arrive: /home|return|arriv|walk|come|came|turn|show|reappear|back|reunit/, praise: /prais|compliment|thank|commend|pat|told|tell/,
};
// What lands as a feeling and relieves a need-like one (the RELIEVES table): the need, the feelings that answer it
// and how strongly. Ordinary opposites (angry and calm, sad and happy) are left alone: mixed feelings are wanted.
export const RELIEVES = {
    bored: { by: ['entertained', 'tickled', 'mirthful', 'playful', 'goofy', 'giddy', 'excited', 'curious', 'focused', 'in_their_element', 'party_mode', 'thrill_of_chase', 'flow_state', 'amused'], k: 1 },
    restless: { by: ['entertained', 'playful', 'giddy', 'in_their_element', 'flow_state', 'calm', 'sated', 'afterglow', 'party_mode'], k: 0.7 },
    apathetic: { by: ['entertained', 'excited', 'curious', 'in_their_element', 'flow_state', 'giddy'], k: 0.6 },
    pent_up: { by: ['sated', 'afterglow', 'relieved'], k: 1 },
    sleepy: { by: ['energised', 'second_wind'], k: 1 },
    tired: { by: ['energised', 'second_wind'], k: 0.8 },
    run_down: { by: ['energised', 'second_wind'], k: 0.6 },
    exhausted_to_the_bone: { by: ['energised', 'second_wind'], k: 0.5 },
    adrenaline_crash: { by: ['energised', 'second_wind', 'calm'], k: 0.6 },
    socially_drained: { by: ['calm', 'peaceful', 'content'], k: 0.6 },
    lonely: { by: ['cuddly', 'affectionate', 'feels_safe', 'reunited', 'chosen_belonging', 'at_ease_with_them', 'cosy_happiness', 'chatty', 'held_together'], k: 1 },
    lonely_in_a_crowd: { by: ['feels_safe', 'reunited', 'chosen_belonging', 'at_ease_with_them', 'cuddly', 'held_together'], k: 1 },
    left_behind: { by: ['reunited', 'chosen_belonging', 'feels_safe'], k: 1 },
    touch_starved: { by: ['cuddly', 'held_together', 'feels_safe', 'afterglow', 'sated'], k: 1 },
    wants_comfort: { by: ['feels_safe', 'held_together', 'relieved', 'cuddly', 'calm'], k: 1 },
    missing_them: { by: ['reunited', 'cuddly', 'affectionate', 'feels_safe'], k: 1 },
    waiting_on_them: { by: ['reunited', 'relieved'], k: 1 },
    separation_anxiety: { by: ['feels_safe', 'relieved', 'reunited'], k: 0.6 },
    reassurance_loop: { by: ['feels_safe', 'relieved', 'reunited'], k: 0.5 },
    homesick: { by: ['cosy_happiness', 'content', 'in_their_element', 'reunited'], k: 0.7 },
    horny: { by: ['sated', 'afterglow'], k: 1 }, heated: { by: ['sated', 'afterglow'], k: 1 }, desperate_for_it: { by: ['sated', 'afterglow'], k: 1 },
    craving: { by: ['sated', 'afterglow'], k: 1 }, starved_for_them: { by: ['sated', 'afterglow'], k: 1 }, touchy: { by: ['sated', 'afterglow'], k: 1 },
    kiss_hungry: { by: ['sated', 'afterglow'], k: 1 },
    sexually_frustrated: { by: ['sated', 'afterglow'], k: 1 }, teased_to_breaking: { by: ['sated', 'afterglow'], k: 1 },
    desperate_for_approval: { by: ['proud', 'flattered', 'vindicated', 'relieved'], k: 0.8 },
    wants_praise: { by: ['proud', 'flattered', 'vindicated'], k: 1 },
    hangry: { by: ['sated', 'content'], k: 1 },
    frustrated: { by: ['relieved', 'vindicated', 'triumphant'], k: 0.7 },
    impatient: { by: ['relieved', 'vindicated', 'triumphant'], k: 0.7 },
};
// Need-like feelings: wants of the body and the heart that something can answer. At a person they fade slowly
// rather than last (see engine/v5/fold.js), except missing someone, which ends when they come back.
export const NEED_FEEL = new Set(Object.keys(RELIEVES).filter(id => !['missing_them', 'waiting_on_them', 'frustrated', 'impatient'].includes(id)));

// ---- Reading who did what ----
const NEG = /\b(?:not|n't|never|no longer|without|refus\w*|won't|wouldn't|can't|cannot|couldn't|doesn't|didn't|don't|isn't|wasn't|aren't|almost|nearly|barely|hardly|wants? to|wanted to|wanting to|wish(?:es|ed)? (?:to|for|he|she|i|they)|going to|gonna|will|'ll|would|should|might|may|could|must|plans? to|planned to|planning to|about to|tries to|tried to|trying to|attempts? to|attempted to|struggles? to|struggled to|fails? to|failed to|before|until|till|unless|if|instead of|offers? to|offered to|offering to|tells? \w+ to|told \w+ to|orders? \w+ to|ordered \w+ to|asks? \w+ to|asked \w+ to|begs? \w+ to|begged \w+ to|pretends? to|pretended to|pretending to|imagines?|imagined|imagining|dreams? of|dreamed of|dreamt of|thinks? (?:about|of)|thought (?:about|of)|promises? to|promised to|ready to|waits? for|waited for|waiting for|no time to|chance to|needs? to|needed to|has to|have to|had to|let'?s|once (?:he|she|i|they|we|you)|how to|whether to|longs? to|longed to|aches? to|ached to|dying to|itching to|desperate to|eager to|meant to|supposed to|forbids?|forbade|denies|denied|stops? (?:him|her|me|them) from|stopped (?:him|her|me|them) from|keeps? (?:him|her|me|them) from|kept (?:him|her|me|them) from)\b/;
const AFTER_NEG = /^\s*(?:nothing|none|little\b|a thing|almost nothing|barely|hardly|very little|no more|in vain)/;
const CLAUSE = /,\s*(?:and|but|then|so|while|as)\s+|\s+(?:and then|and|but|then|while|whereupon)\s+|;\s*|,\s+/;
const PRONOUN_WORDS = ['i', 'me', 'my', 'myself', 'mine', 'we', 'us', 'our', 'ours', 'ourselves', 'you', 'your', 'yours', 'yourself', 'he', 'him', 'his', 'himself', 'she', 'her', 'hers', 'herself', 'they', 'them', 'their', 'theirs', 'themselves'];
const HE = new Set(['he', 'him', 'his', 'himself']), SHE = new Set(['she', 'her', 'hers', 'herself']), I = new Set(['i', 'me', 'my', 'myself', 'mine']),
    WE = new Set(['we', 'us', 'our', 'ours', 'ourselves']), YOU = new Set(['you', 'your', 'yours', 'yourself']), THEY = new Set(['they', 'them', 'their', 'theirs', 'themselves']);
const TITLES = new Set(['mr', 'mrs', 'ms', 'miss', 'dr', 'doctor', 'sir', 'lord', 'lady', 'madam', 'mister', 'nurse', 'professor', 'officer', 'detective', 'father', 'mother', 'the']);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const nameTokens = n => String(n ?? '').toLowerCase().replace(/[^a-z' -]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !TITLES.has(w));
const norm = t => String(t ?? '').replace(/[\u2019\u2018]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/\u2014|\u2013/g, ', ');
// Speech, out-of-character notes, markup and the hidden line come out first; questions are dropped.
const prose = t => norm(t).replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/"[^"\n]*"/g, ' , ').replace(/\*/g, '');
const SEX_CONTEXT = /\b(?:cock|cunt|pussy|thrust\w*|inside (?:her|him|me)|moan\w*|naked|nipples?|clit\w*|erection|hips (?:buck|snap|stutter)|bucks?|grind\w*|sheets|orgasm\w*|climax\w*|fuck\w*|making love|made love|between (?:her|his|my) (?:legs|thighs))\b/;

// ctx: { char: { names, pro }, user: { names, pro }, cast: [names], first } (first: the text is the player's own
// message, so I / me / my is her character). Returns { char: [{ act, text }], user: [...] }, each act once per person.
// Remembered by text and who's who: the needs and the fold read every message of the chat again on each change.
const MEMO = new Map();
export function actsIn(text, ctx = {}) {
    const key = `${ctx.first ? 1 : 0}|${ctx.char?.pro ?? ''}|${ctx.user?.pro ?? ''}|${(ctx.char?.names ?? []).join('/')}|${(ctx.user?.names ?? []).join('/')}|${(ctx.cast ?? []).join('/')}|${text}`;
    const hit = MEMO.get(key); if (hit) return hit;
    const res = actsInRaw(text, ctx);
    if (MEMO.size > 4000) MEMO.delete(MEMO.keys().next().value);
    MEMO.set(key, res); return res;
}
function actsInRaw(text, ctx = {}) {
    const out = { char: new Map(), user: new Map() };
    const t = prose(text).toLowerCase();
    if (!t.trim()) return { char: [], user: [] };
    const cPro = ctx.char?.pro ?? '', uPro = ctx.user?.pro ?? '', first = Boolean(ctx.first);
    const cNames = (ctx.char?.names ?? []).flatMap(nameTokens), uNames = (ctx.user?.names ?? []).flatMap(nameTokens), castNames = (ctx.cast ?? []).flatMap(nameTokens).filter(n => !cNames.includes(n) && !uNames.includes(n));
    const all = [...new Set([...PRONOUN_WORDS, ...cNames, ...uNames, ...castNames])].sort((a, b) => b.length - a.length);
    const tok = new RegExp(`\\b(?:${all.map(esc).join('|')})(?:'s)?\\b`, 'g');
    const sex = SEX_CONTEXT.test(t);
    // Only the acts that appear anywhere in the text are looked for clause by clause (most messages hold one or two).
    const here = ACTS.filter(act => (KEYS[act.id]?.test(t) ?? true) && act.re.test(t));
    if (!here.length) return { char: [], user: [] };
    let lastNamed = '';
    // The role a person word stands for: 'char', 'user', 'both', or '' (someone else, or can't tell).
    const roleOf = w => {
        w = w.replace(/'s$/, '');
        if (cNames.includes(w)) return (lastNamed = 'char');
        if (uNames.includes(w)) return (lastNamed = 'user');
        if (castNames.includes(w)) return (lastNamed = 'cast', '');
        if (WE.has(w) || THEY.has(w)) return 'both';
        if (I.has(w)) return first ? 'user' : '';
        if (YOU.has(w)) return first ? 'char' : 'user';
        const g = HE.has(w) ? 'he' : SHE.has(w) ? 'she' : '';
        if (!g) return '';
        // He or she: whoever of the two has that pronoun; when both do, the one named last; when only one is known,
        // the other pronoun is the other person. In her own message a third-person "she" can be her character.
        if (cPro === g && uPro !== g) return 'char';
        if (uPro === g && cPro !== g) return 'user';
        if (cPro === g && uPro === g) return lastNamed === 'char' || lastNamed === 'user' ? lastNamed : '';
        if (!uPro && cPro) return 'user';
        if (!cPro && uPro) return 'char';
        return first ? 'char' : '';
    };
    const add = (role, act, s) => { for (const k of role === 'both' ? ['char', 'user'] : [role]) if (out[k] && !out[k].has(act.id)) out[k].set(act.id, { act, text: s }); };
    for (const para of t.split(/\n+/)) {
        let carry = '';
        for (const sent of para.split(/(?<=[.!?])\s+/)) {
            if (/\?\s*$/.test(sent)) { carry = ''; continue; }
            for (const clause of sent.split(CLAUSE)) {
                const c = clause.trim(); if (!c) continue;
                // The clause's own subject: the first person word in it, or the one carried from the clause before.
                let persons = null;
                const people = () => persons ??= [...c.matchAll(tok)].map(m => ({ at: m.index, end: m.index + m[0].length, w: m[0] }));
                for (const act of here) {
                    const m = act.re.exec(c); if (!m) continue;
                    const rest = c.slice(m.index);
                    if (act.bad?.test(rest)) continue;
                    if (act.sex && !sex && /^(?:comes?|came|coming)\b/.test(m[0])) continue;
                    const before = c.slice(0, m.index);
                    if (NEG.test(before) || AFTER_NEG.test(c.slice(m.index + m[0].length))) continue;
                    // The doer: the nearest person word before the act (she watches him eat: him), else the clause's subject
                    // or the one carried over.
                    // A possessive that starts the act ("her headache eases", "his breathing slows") is whose it is.
                    const lead = people().find(p => p.at === m.index), pre = people().filter(p => p.end <= m.index).at(-1);
                    const subjRole = lead ? roleOf(lead.w) : pre ? roleOf(pre.w) : carry;
                    // The one it's done to: a person word inside the act after its first word, or just after it.
                    const inner = people().filter(p => p.at > m.index && p.at < m.index + m[0].length + 28).filter(p => !/^(?:he|she|i|they|we)$/.test(p.w))[0];
                    const objRole = inner ? roleOf(inner.w) : '';
                    const roles = act.who === 'subj' ? [subjRole] : act.who === 'obj' ? [objRole] : act.who === 'self' ? [objRole || subjRole] : [subjRole, objRole];
                    for (const role of roles) if (role) add(role, act, m[0]);
                }
                // The clause's own subject (its first person word, near the start) carries to the next clause.
                const head = c.slice(0, 30); tok.lastIndex = 0; const s0 = tok.exec(head); tok.lastIndex = 0;
                if (s0) { const r0 = roleOf(s0[0]); if (r0) carry = r0; }
            }
        }
    }
    return { char: [...out.char.values()], user: [...out.user.values()] };
}
const val = (x, m) => typeof x === 'function' ? x(m) : x;
// The needs a list of acts fills: { id: { set } | { add, cap }, why }.
export function needsMet(acts = []) {
    const out = {};
    for (const { act, text } of acts) for (const [id, e] of Object.entries(val(act.need, text) ?? {})) {
        const was = out[id];
        if (!was || (e.set ?? 0) > (was.set ?? 0) || (!was.set && (e.add ?? 0) > (was.add ?? 0))) out[id] = { ...e, why: text };
    }
    return out;
}
// The facts a list of acts ends and eases, and the feelings it relieves.
export function factsEnded(acts = []) { const off = new Set(), ease = new Set(); for (const { act, text } of acts) { for (const id of val(act.off, text) ?? []) off.add(id); for (const id of val(act.ease, text) ?? []) ease.add(id); } for (const id of off) ease.delete(id); return { off, ease }; }
export function feelingsRelieved(acts = []) { const out = {}; for (const { act, text } of acts) for (const [id, k] of Object.entries(val(act.relieves, text) ?? {})) out[id] = Math.max(out[id] ?? 0, k); return out; }
export const easesBody = (acts = []) => acts.some(({ act }) => act.eases || act.id === 'painkiller' || act.id === 'sleep' || act.id === 'nap');
export const calms = (acts = []) => acts.filter(({ act }) => act.calms || ['touch', 'sleep', 'bathe', 'massage', 'play', 'talk'].includes(act.id)).length;
export const arrivals = (acts = []) => acts.some(({ act }) => act.arrive);
