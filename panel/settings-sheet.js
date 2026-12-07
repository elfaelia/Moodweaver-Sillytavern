// The settings sheet, and clearing pins or everything.
import { CYCLE_DEFAULT, ROTATE_KINDS } from '../engine/prompt.js';
import { persist, personKeyOfSubject, playerName, subjectName, target } from '../app/chat.js';
import { launchSettings } from '../app/launcher.js';
import { syncPrompt } from '../app/note.js';
import { bondList } from '../app/replies.js';
import { CHAR_SYSTEMS, charSystem, settings } from '../app/settings.js';
import { KEY, ctx, ui } from '../app/state.js';
import { cleanBoardMeta } from '../engine/board.js';
import { METERS, cleanBond, setMeter } from '../engine/bond.js';
import { escapeHtml as esc, shortName } from '../engine/util.js';
import { ERA_LINE_CHOICES } from '../engine/period.js';
import { CATEGORIES } from '../data/catalogue.js';
import { freshState } from '../engine/state.js';
import { changeState, render } from './render.js';
import { writerChoices, writerName } from '../app/writer.js';
import { WEB_SHAPES } from '../engine/web.js';
import { HABIT_FAMILIES } from '../engine/patterns.js';

// 2.0: Settings as an observatory. A small sky at the top, then one card per subject, each folded to a line that
// says what's inside. Switches sit on the right like every other switch in the panel; long explanations fold to an
// \u24d8 line. The data-settings names stay the same, so the token pill and the Settings \u203a Panel links still land.
const on = k => settings()[k] !== false, yes = k => settings()[k] === true;
const sw = (attr, checked, title, note = '') => `<label class="mw-toggle mw-set-row"><input type="checkbox" ${attr} ${checked ? 'checked' : ''}><span><b>${title}</b>${note ? `<small>${note}</small>` : ''}</span></label>`;
const choice = (key, title, options, note = '') => `<label class="mw-field mw-set-row mw-set-choice"><span><b>${title}</b>${note ? `<small>${note}</small>` : ''}</span><select data-setting-choice="${key}" aria-label="${title}">${options.map(([v, l]) => `<option value="${v}" ${String(settings()[key]) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
const card = (key, icon, color, title, sub, body, open = false) => `<details class="mw-advanced mw-set-card" data-settings="${key}" style="--mw-set:${color}"${open ? ' open' : ''}><summary><span class="mw-set-icon" aria-hidden="true">${icon}</span><span class="mw-set-title"><b>${title}</b><small>${sub}</small></span></summary><div class="mw-set-body">${body}</div></details>`;
// 4.4.0: Default / On / Off for one character, saved with the character (every chat with them follows it).
const globalOn = ([key, , , offV]) => offV !== undefined ? (settings()[key] ?? '') !== offV : settings()[key] !== false;
function charSystemsCard() {
    const ch = target(); if (!ch?.avatar) return '';
    const who = shortName(ch.name ?? 'this character'), set = CHAR_SYSTEMS.filter(r => charSystem(ch, r[0]) !== undefined).length;
    const row = r => { const v = charSystem(ch, r[0]), d = globalOn(r) ? 'on' : 'off';
        return `<label class="mw-field mw-set-row mw-set-choice"><span><b>${esc(r[1])}</b><small>${esc(r[2])}</small></span><select data-char-sys="${r[0]}" aria-label="${esc(r[1])} for ${esc(who)}"><option value="" ${v === undefined ? 'selected' : ''}>Default (${d})</option><option value="on" ${v === true ? 'selected' : ''}>On</option><option value="off" ${v === false ? 'selected' : ''}>Off</option></select></label>`; };
    return card('character', '\u2609', '#e7c3a0', `Just for ${esc(who)}`, set ? `${set} set differently for ${esc(who)}` : 'Everything follows the settings below', `
            <p class="mw-fine mw-keep">Some systems suit one character and get in the way with another. These are saved with ${esc(who)}, so every chat with them follows them. Default follows the switch further down.</p>
            ${CHAR_SYSTEMS.map(row).join('')}`);
}
export function settingsView(state) {
    const whose = ui.who === 'user' ? playerName() : ui.who === 'story' ? 'the story' : subjectName();
    const n = pinCounts(), words = n ? pinWords(n) : '';
    const combosOn = ['natureFit', 'typeFit', 'layerCombos', 'skillCombos', 'combosOn'].filter(on).length + (settings().moodClash !== 'off' ? 1 : 0);
    const threadsOn = ['clocks', 'strings', 'traumaBonds', 'turningPoints', 'echoes', 'shelf', 'web'].filter(on).length;
    const feelingsOn = ['aftermath', 'actBreaks', 'snaps', 'stress', 'opinions', 'secrets', 'factOpposites'].filter(on).length;
    return `<section class="mw-settings">
        ${charSystemsCard()}
        ${card('sent', '\u25f7', '#efd59c', 'Tokens and the note', 'What goes to Claude each reply, and where', `
            <div data-token-count class="mw-token-count"></div><p data-budget-warning class="mw-fine" hidden></p>
            <div data-cost-check></div>
            ${choice('noteOrder', 'Where the notes sit', [['after', 'After your message'], ['rules', 'Around your message'], ['before', 'Before your message']], 'Claude pays most attention to whatever it reads last.')}
            <p class="mw-fine mw-keep">${{ after: 'Everything Moodweaver sends comes after your newest message, so moods, settings and writing rules count most; a small detail in your message can get less attention.', rules: 'Moods, facts and the rest come before your message; only the point of view, writing rules and the hidden-line reminder come after it. A middle way.', before: 'Everything comes before your message except the hidden-line reminder, so your own message counts most.' }[settings().noteOrder] ?? ''}</p>
            ${sw('data-setting-bool="splitNote"', on('splitNote'), 'Cache the parts that never change', 'The rules that are the same every reply go once at the very top, where they\u2019re cached and cost about a tenth. Best on. It works with any of the three above.')}
            ${sw('data-setting-bool="cycle"', settings().cycle !== false, 'Take turns (cycling)', 'The parts ticked below go every other reply instead of every reply, each on its own beat, so a different few rest each time. The replies in between still carry them. Feelings, the dynamic and anything the scene touches always go.')}
            ${settings().cycle !== false ? ROTATE_KINDS.map(([k, label]) => { const key = `cycle${k[0].toUpperCase()}${k.slice(1)}`; return sw(`data-setting-bool="${key}"`, settings()[key] ?? CYCLE_DEFAULT.includes(k), label, ''); }).join('') : ''}
            ${sw('data-setting-bool="weaveOnDemand"', settings().weaveOnDemand !== false, 'Hidden line on demand', 'The hidden line always reports moods, feelings, facts and the rest. Its rarer fields (crimes, strings, clocks, planted things, arcs) are asked for only when the scene turns their way or every few replies. Off asks for every field every reply.')}
            ${sw('data-setting-bool="sceneAware"', settings().sceneAware === true, 'Scene-aware sending', 'Mind settings below strong, and traits sitting in the background, wait until the scene touches them instead of going every reply. Strong ones and your core traits always go.')}
            <label class="mw-set-num">Target for the fresh part <input type="number" data-setting="tokenBudget" min="160" max="3000" value="${settings().tokenBudget}" aria-label="Token target"></label>
            ${choice('budgetMode', 'Over the target', [['trim', 'Take turns'], ['warn', 'Only warn me']], 'Take turns leaves out a few whole lines that can wait (never part of a line), a different few each reply, so everything you switched on still gets through. Your settings, moods, facts and the relationship are always sent.')}
            ${settings().budgetMode !== 'warn' ? `<p class="mw-fine">Always send, even over the target:</p>${ROTATE_KINDS.map(([k, label]) => { const key = `always${k[0].toUpperCase()}${k.slice(1)}`; return sw(`data-setting-bool="${key}"`, on(key), label, ''); }).join('')}` : ''}
            <label class="mw-set-num">Price per million input tokens, in dollars <input type="number" data-setting="pricePerM" min="0" max="200" step="0.01" value="${settings().pricePerM || ''}" placeholder="from OpenRouter" aria-label="Price per million input tokens"></label>
            <p class="mw-fine">From your model\u2019s page on OpenRouter. With it, the meter above shows what Moodweaver\u2019s part costs a reply.</p>
            ${sw('data-field="sceneBreathing"', state.sceneBreathing !== false, 'Scene pace', 'Lets a quiet scene stay quiet, with the people in it still wanting things and acting on them. When the last replies keep circling the same beat and the same actions, or you ask to move on, it says so. Your short messages never count as boredom.')}
            ${sw('data-setting-bool="impersonateContext"', settings().impersonateContext !== false, 'Continuity when Claude writes for you', 'When you ask Claude to write your character\u2019s message, one short line says where things physically stand: place, time, who is there, what you are wearing and carrying, what the story has left on you. Never your feelings, intentions or choices.')}
            ${sw('data-setting-bool="swipeMemory"', on('swipeMemory'), 'Swipe memory', 'When you swipe, Claude hears in a line how the take you threw away opened and went, so the new one goes somewhere else. Only on swipes.')}
            ${sw('data-setting-bool="wovenMoods"', on('wovenMoods'), 'Moods as one blend', 'Each person\u2019s feelings go as one woven state: the strongest lead, the middle ones edge them, the faint ones sit under it. Off sends them as a list by strength.')}
            ${sw('data-setting-bool="houseStyle"', settings().houseStyle !== false, 'Cleaner writing as a house style', 'Your Cleaner writing rows go as one short paragraph every reply. A row\u2019s full rule goes only when its habit turns up in the last replies, quoted, so nothing you banned can quietly come back. Rows that text can\u2019t show come up in full now and then. Off sends every rule in full every reply, as before.')}
            ${sw('data-setting-bool="samenessAlarm"', on('samenessAlarm'), 'Sameness alarm', 'Reads Claude\u2019s last five replies for repeated pet names, phrases and sentence shapes, and names them only when it finds some. The Pattern breaker switch in Caught lately on Story makes it stricter.')}
            ${choice('habitSensitivity', 'Habit checks', [['gentle', 'Gentle'], ['normal', 'Normal'], ['strict', 'Strict']], 'How much evidence the sameness alarm and Cleaner writing need before they correct a habit, and how many corrections go in one reply (3, 4 or 6). Your own Cleaner writing rows come first; the rest wait their turn. Repeats tied to things in the story (a thing in play, a planted detail, their own pet names, sayings and sample lines) are left alone as motifs.')}
            <details class="mw-advanced"><summary>Kinds of habit it looks for</summary>${HABIT_FAMILIES.map(([id, label]) => sw(`data-habit-fam="${id}"`, !settings().habitOff?.[id], label)).join('')}</details>
            ${sw('data-setting-bool="fillInChip"', on('fillInChip'), 'Offer to add a missing hidden line', 'When Claude forgets the hidden line Moodweaver reads after a reply, a button under that reply adds it in one tap.')}
            ${sw('data-setting-bool="blendPlan"', yes('blendPlan'), 'Ask Claude to plan before writing', 'Asks Claude to work out how your strongest settings fit together before it writes. Opus 5.5 does this anyway, so best off.')}
            <details class="mw-sent-full"><summary>What\u2019s sent, in full</summary><pre data-audit></pre><b class="mw-pre-label">Ready to send</b><pre data-preview></pre><b class="mw-pre-label">Last reply</b><pre data-last-prompt></pre></details>
`)}
        ${card('writers', '\u270e', '#b9d7f2', 'Writers', settings().writerMain && settings().writerAlt ? `${esc(writerName(settings().writerMain) || 'Main')} and ${esc(writerName(settings().writerAlt) || 'stand-in')}` : 'Not set', `
            ${writerChoices().length ? `${choice('writerMain', 'Main writer', [['', 'Not set'], ...writerChoices()], 'The model that writes most replies.')}
            ${choice('writerAlt', 'Stand-in writer', [['', 'Not set'], ...writerChoices()], 'The one you switch to with one tap on the Scene page.')}
            ${choice('fillInWriter', 'Writes a missing hidden line', [['', 'Whoever is writing'], ...writerChoices()], 'When you tap to add a hidden line a reply forgot, this model writes it, with the same chat and notes. Moodweaver switches to it for that one line and back again straight after.')}
            <p class="mw-fine">These are SillyTavern Connection Profiles. Make one for each model in SillyTavern first (the plug icon \u203a Connection Profiles), then pick them here.</p>`
            : '<p class="mw-fine">Make a Connection Profile for each model in SillyTavern first (the plug icon \u203a Connection Profiles), then pick them here.</p>'}`)}
        ${card('feelings', '\u263e', '#c9b8f0', 'Feelings and people', `${feelingsOn} of 7 extras on`, `
            ${choice('showsMode', 'How feelings show', [['all', 'Default + yours'], ['mine', 'Only yours'], ['off', 'Names only']])}
            ${choice('contagion', 'Your feelings rubbing off', [['scene', 'When it fits'], ['off', 'Off']])}
            <p class="mw-fine">When the story reads a feeling in you, a character with the empathy for it now and then feels a faint echo of it. Warm traits make it likelier; cold-blooded, psychopathic, narcissistic or cruel ones stop it.</p>
            ${sw('data-setting-bool="aftermath"', on('aftermath'), 'Strong feelings leave an aftermath', 'Shaking hands after terror, a short fuse after rage.')}
            ${sw('data-setting-bool="offstage"', on('offstage'), 'Dark side off-stage', 'Somewhere their dark side lives (where their evidence or crimes are kept, a basement, a dark room, someone held captive), the face they show people steps back and the real traits lead. Charm there is a tool, used on purpose.')}
            ${sw('data-setting-bool="actBreaks"', on('actBreaks'), 'The act can crack or drop', 'Very strong sadness or anger, or extreme stress, wears through what they show the world: it cracks, then drops, then comes back over a reply or two.')}
            ${sw('data-setting-bool="snaps"', on('snaps'), 'A shock can break a feeling at once', 'Strong anger, coldness, cruelty, cockiness, desire or joy get a roll each reply. If the moment really hits them, it breaks and something else takes its place, or it holds this time. Strong Restraint gets the same roll for giving way. Their personality, the dynamic, drink, desire and how close you are set the odds, shown on Moods.')}
            ${sw('data-setting-bool="stress"', on('stress'), 'Stress and breaking points', 'Builds from what gets to them and against their beliefs and nature; hard hits leave conditions that stay until the story clears them.')}
            ${choice('stressEase', 'How stress lets go', [['self', 'By itself'], ['slow', 'Slowly'], ['cope', 'Only when they cope']], 'By itself: good moments and time ease it. Slowly: good moments help a little, coping and rest a lot. Only when they cope: it never fades on its own.')}
            ${on('stress') ? sw('data-setting-bool="youStress"', on('youStress'), 'Your stress too', 'Your character gets a Stress card on your Mind tab. It builds from what the story reads in what you write, crimes you helped with or know about, and your secrets coming out. The others see it and react; your character never breaks unless you write it.') : ''}
            ${sw('data-setting-bool="copeSlip"', on('copeSlip'), 'Coping can slip into unhealthy (experimental)', 'Leaning on a way too hard, or turning it on someone (without their say, to control them, in anger), slowly turns it into its unhealthy version. Never at once; it eases back if they stop.')}
            ${sw('data-setting-bool="copeRecover"', on('copeRecover'), 'Unhealthy coping can recover', 'A long stretch without leaning on an unhealthy way slowly turns it into its middling or healthy version; leaning on it hard again slides it back.')}
            ${sw('data-setting-bool="copeEscalate"', on('copeEscalate'), 'Unhealthy coping takes more over time', 'Tolerance builds, so it has to go further or somewhere new to work, and going without it for a while is its own strain. Never more often, only further, and one way at a time.')}
            ${sw('data-setting-bool="opinions"', on('opinions'), 'Feelings about other people build up', 'Sent only when the scene names that person.')}
            ${choice('consequences', 'Consequences for me', [['off', 'Off'], ['body', 'Body only'], ['impulses', 'Body and impulses']], 'What the story may write in your character when things hurt or a trauma bond forms: Body only is a flinch, shock, pain, the pull to look; Body and impulses adds small urges, like going back or defending them. Your words and choices always stay yours.')}
            ${sw('data-setting-bool="secrets"', on('secrets'), 'Secrets and leverage', 'Hidden, suspected, known, out.')}
            ${sw('data-setting-bool="crimes"', on('crimes'), 'Crimes and heat', 'The story logs crimes on the character\u2019s profile; heat makes them careful. Nothing is sent while it\u2019s quiet. No dice, and nobody is caught unless the story writes it or you tap Caught.')}
            ${sw('data-setting-bool="evidence"', on('evidence'), 'Evidence', 'The things crimes leave behind, on the Crime page: found, taken, destroyed or with the police, and sent only when the scene comes near them.')}
            ${sw('data-setting-bool="crimeStress"', on('crimeStress'), 'Crimes add stress', 'Only for someone who\u2019d feel it: what comes easy to them and how they see it (on the Crime page) take most or all of it away.')}
            ${choice('crimePressure', 'Pressure from outside', [['story', 'Follows the story'], ['never', 'Never'], ['fit', 'When it fits'], ['more', 'More often']], 'When the heat is high (or any heat, on More often), the story may let the world press in when it fits the scene. Follows the story goes by How much people notice: only red hot on Easy to fool, high heat on As it comes, any heat on Sharp or Nothing gets past. It never ends anything on its own.')}
            ${sw('data-setting-bool="rewindOn"', on('rewindOn'), 'Deleting messages undoes them', 'Delete messages from the end and everything they changed goes back: moods, meters, the dynamic, facts, skills and the scene. Anything you changed by hand since stays as you set it.')}
            ${sw('data-setting-bool="factOpposites"', on('factOpposites'), 'Opposite facts switch each other off', 'Hot takes off Cold, Drunk takes off Tipsy. Pinned ones stay.')}
            ${sw('data-setting-bool="factsWhenRelevant"', on('factsWhenRelevant'), 'Who-they-are facts only when the scene touches them', 'Looks, style, voice, job and past. Saves tokens when the card already says it.')}
            ${sw('data-setting-bool="traitFocus"', on('traitFocus'), 'Traits in focus', 'Three in full each reply, the rest as names in the background.')}
            ${sw('data-setting-bool="diceOn"', on('diceOn'), 'Dice checks for skills in play')}
            ${on('diceOn') ? sw('data-setting-bool="abilityChecks"', on('abilityChecks'), 'Physical and mental checks', 'When the scene calls on something physical or mental that nobody has a skill for, traits and state roll for it: clumsy, drunk, tired or hurt pull it down; athletic, focused or sharp push it up. Only rolled when something changes the odds.') : ''}
            ${sw('data-setting-bool="autoWants"', yes('autoWants'), 'Wants from the meters', 'When a Bonds meter runs strong, they want what follows from it. \u2715 on the Wants tab takes one away for good.')}
            ${sw('data-setting-bool="wantSuggest"', on('wantSuggest'), 'Let the story suggest new wants', 'Offered as chips on the Wants tab; nothing is added until you tap one.')}
            ${sw('data-setting-bool="arcOffers"', on('arcOffers'), 'Offer arcs the story starts', 'A chip on Scene when the story begins a slow burn, a corruption and so on.')}`)}
        ${card('threads', '\u29d6', '#9fc7e8', 'Story threads', `${threadsOn} of 7 on`, `
            ${choice('bondLook', 'Bond pages look', [['chart', 'Star chart'], ['list', 'Side by side']], 'Star chart draws it: a heart map with a trail, and the cast as stars. Side by side writes it: each side as rows of stars, and the cast as a list.')}
            <p class="mw-fine">What runs between the two of them over time, shown under Bonds. Each one is read from the story, follows Pace, and goes back with a swipe or a rewind.</p>
            ${sw('data-setting-bool="clocks"', on('clocks'), 'Clocks', 'Things that are coming (found out, breaks, the deal\u2019s last day). Risky moments fill them; when one is full it lands.')}
            ${choice('clockMode', 'When a clock is full', [['ask', 'Ask me first'], ['auto', 'It lands by itself'], ['off', 'Clocks don\u2019t tick']], 'Ask me first shows a \u201cLet it land now?\u201d button, and nothing happens until you tap it. Each clock can change this on Bonds.')}
            ${sw('data-setting-bool="shapeClocks"', on('shapeClocks'), 'The shape brings its own clock', 'An affair brings Found out, a captive scene brings Breaks, or breaks out. Up to four clocks at once.')}
            ${sw('data-setting-bool="forecast"', on('forecast'), 'Forecast', 'On Bonds only: about how many replies until a clock fills, at its recent rate.')}
            ${sw('data-setting-bool="odds"', on('odds'), 'Odds this reply', 'On Bonds only: how likely a clock is to move this reply.')}
            ${sw('data-setting-bool="strings"', on('strings'), 'Strings', 'Who holds what over whom: from secrets, crimes, the story, or you. Spending one shifts the power between them.')}
            ${sw('data-setting-bool="traumaBonds"', on('traumaBonds'), 'Trauma bonds', 'Harm then warmth, again and again, binds either of them tighter. Shown on Bonds once it has formed. What it may do to your character follows Consequences for me under Feelings and people.')}
            ${sw('data-setting-bool="turningPoints"', on('turningPoints'), 'Turning points', 'The moments everything is built on: the last two and the biggest are sent, about 30 tokens.')}
            ${sw('data-setting-bool="echoes"', on('echoes'), 'Echoes', 'When a scene rhymes with an old turning point, one line so the story can call back to it.')}
            ${sw('data-setting-bool="web"', on('web'), 'The web', 'Everyone who knows someone, and how they feel about each other. Triangles, affairs, rivals and jealous watchers are found by themselves, and sent only with a third person in the scene, two at most.')}
            <details class="mw-advanced"><summary>Shapes the web finds</summary>${WEB_SHAPES.map(([id, label]) => sw(`data-web-shape="${id}"`, !settings().webShapesOff?.[id], label)).join('')}</details>
            ${choice('offscreen', 'Offscreen lives', [['off', 'Off'], ['subtle', 'Subtle'], ['lively', 'Lively']], 'At a time skip, people out of the scene go on living: feelings grow and clocks tick. Nobody is brought into a scene by it. You get a While you were away note on Bonds.')}
            ${choice('webQuiet', 'People go quiet after', [[10, '10 replies'], [20, '20 replies'], [30, '30 replies'], [50, '50 replies'], [80, '80 replies']], 'Not named for this long and not in the scene, they move to a quiet list. They keep their feelings and wake when named.')}
            ${sw('data-setting-bool="loreChips"', on('loreChips'), 'Save to lorebook chips', 'When a hold, a turning point or a secret comes out, Bonds offers to save it to the character\u2019s lorebook so later chats know it too.')}
            ${sw('data-setting-bool="shelf"', on('shelf'), 'Chekhov\u2019s shelf', 'Things the story planted and hasn\u2019t paid off. When things go quiet, Bonds offers one to pay off.')}`)}
        ${card('combos', '\u2726', '#f0c987', 'Combos', `${combosOn} of 5 on`, `
            <p class="mw-fine">Every kind of combo in one place: two things that together make something more than either alone. Each is one short line at most, so they stay light on tokens.</p>
            ${sw('data-setting-bool="natureFit"', on('natureFit'), 'Trait combos: how their natures fit', 'Their traits against yours (a gentleman and a wild thing, a liar and a truth-teller). Shown on Bonds as By nature. Sent when the scene touches it, or every sixth reply.')}
            ${sw('data-setting-bool="typeFit"', on('typeFit'), 'Type combos: how their personality types get on', 'When you and the character both have a Myers-Briggs or Enneagram type set (Mind), one line on how those types tend to get on, as lovers or as friends. Sent about one reply in three, or when the scene touches it.')}
            ${choice('traitCombos', 'Which traits make combos', [['all', 'All clear traits'], ['starred', 'Starred only']], 'All clear traits: any trait at the second moon or above can pair up, and a strong unstarred one can bend the dynamic when no starred one does. Starred only: just the starred ones.')}
            ${choice('natureCap', 'Trait combos a reply, at most', [['1', '1'], ['2', '2'], ['3', '3']], 'Picked at random from all their pairings, stronger ones more often. More than one only go when the scene touches them.')}
            ${choice('mindCap', 'Mind combos a reply, at most', [['0', 'Off'], ['1', '1'], ['2', '2'], ['3', '3']], 'Mind with Mind (autism and ADHD, two sensation seekers) and traits with Mind (a control freak with someone demand avoidant). On top of the trait combos, picked the same way: stronger ones more often, lighter ones now and then.')}
            ${choice('skillCap', 'Skill combos a reply, at most', [['1', '1'], ['2', '2'], ['3', '3']], 'Per person. A skill meeting the other person\u2019s skill, traits or Mind.')}
            ${choice('bendCap', 'Traits bending the dynamic, at most', [['1', '1'], ['2', '2'], ['3', '3']], 'A trait (starred first) colouring the dynamic they\u2019re in. When more fit, they take turns.')}
            ${choice('moodClash', 'When their moods meet', [['off', 'Off'], ['sometimes', 'Now and then'], ['often', 'Often']], 'Mood combos: your strongest mood against theirs, whether it fits, leads or rubs. Shown on Bonds as Right now. Traits never count.')}
            ${choice('dynamicNames', 'Dynamic names sent to Claude', [['one', 'One'], ['none', 'None'], ['all', 'All layers']], 'The names are for you, on the Dynamics page. One: the dynamic right now by name (the one underneath only when it\u2019s a different kind, now and then). None: no names, only who they are, what each wants and how each feels. All layers: the old stack (a second card, underneath, combos). The two switches below only work with All layers. Each character can have its own under \u201cJust for\u201d.')}
            ${choice('layerCap', 'Dynamic combos a reply, at most', [['1', '1'], ['2', '2'], ['3', '3']])}
            ${sw('data-setting-bool="layerCombos"', on('layerCombos'), 'Dynamic combos', 'Who they are to each other, the dynamic now and underneath, and their natures lining up into one story (a professor who is also a lover). Sent as \u201ctogether, \u2026\u201d.')}
            ${sw('data-setting-bool="secondCard"', on('secondCard'), 'A second card right now', 'Next to the main dynamic, one from another group that fits the scene too, light or dark. Sent as \u201cand also right now, \u2026\u201d.')}
            ${sw('data-setting-bool="skillCombos"', on('skillCombos'), 'Skill combos', 'Two skills in play at once, as one line.')}
            ${sw('data-setting-bool="combosOn"', on('combosOn'), 'Turn-on combos', 'Two turn-ons at once fire a bigger effect. Also on the Wants tab.')}
            ${choice('turnComboCap', 'Turn-on combos a reply, at most', [['1', '1'], ['2', '2'], ['3', '3']])}
            ${choice('eraLines', 'Period lines a reply, at most', ERA_LINE_CHOICES.map(v => [String(v), String(v)]), 'The same setting as on the Period tab. When more apply, they take turns.')}`)}
        ${card('turns', '\u21cb', '#e7a6c4', 'Turn-ons', ({ fit: 'Sent when they fit the moment', heat: 'Sent only in intimate scenes', all: 'Sent every reply' })[settings().turnsSend] ?? '', `
            ${choice('turnsSend', 'When they\u2019re sent', [['fit', 'When they fit'], ['heat', 'Intimate only'], ['all', 'Always']])}
            <p class="mw-fine">Turn-ons always stay on and saved; this only changes when they go into the note. <b>When they fit:</b> all of them in an intimate scene, otherwise only ones the scene touches.</p>
            ${choice('turnsEvery', 'A reminder every few replies', [[0, 'Off'], [2, '2'], [3, '3'], [4, '4'], [5, '5'], [6, '6'], [8, '8'], [10, '10']])}
            ${choice('turnsNudge', 'Turn-ons in each reminder', [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5'], ['all', 'All']], 'Picked at random from each person\u2019s turn-ons, new ones each reminder. Only for the reminder: ones that fit the moment still go as well.')}
            ${sw('data-setting-bool="turnsStrong"', yes('turnsStrong'), 'Strong ones only', 'Third and fourth moon.')}`)}
        ${card('board', '\u2601', '#9fc6c0', 'Info board', on('boardSend') ? 'Sent with each reply' : 'Not sent', `
            ${sw('data-setting-bool="boardSend"', on('boardSend'), 'Send the board prompt', 'If this is on, take the info board out of your preset.')}
            ${sw('data-setting-bool="boardPresent"', on('boardPresent'), 'Present line moves the cast in and out')}
            ${sw('data-setting-bool="castAuto"', on('castAuto'), 'The story moves the cast\u2019s feelings and facts', 'Only for cast in the scene, one feeling and one fact at most.')}
            ${sw('data-setting-bool="boardStrip"', on('boardStrip'), 'Keep old boards out of the prompt', 'You still see them in the chat.')}
            ${sw('data-setting-bool="boardWithWeave"', on('boardWithWeave'), 'Board words move feelings too')}
            ${sw('data-setting-bool="boardPins"', yes('boardPins'), 'Let me pin and correct the board', 'Also lets you set needs by hand.')}
            ${sw('data-setting-bool="boardMemories"', yes('boardMemories'), 'Save turning points as memories')}`)}
        ${card('panel', '\u2726', '#9fd3c9', 'The panel', 'What shows, and how it moves', `
            ${sw('data-setting-bool="whyOn"', on('whyOn'), 'Show why', 'A faint line under moods and facts the story moved.')}
            ${sw('data-setting-bool="wantsTab"', on('wantsTab'), 'Wants chapter', 'Wants you already set still reach the story.')}
            ${sw('data-setting-bool="musicTab"', on('musicTab'), 'Music on the dock', 'Hidden, songs you switched on keep playing.')}
            ${sw('data-setting-bool="dockClose"', on('dockClose'), 'Close button on the dock')}
            ${sw('data-setting-bool="swipeTabs"', on('swipeTabs'), 'Swipe sideways between chapters')}
            ${sw('data-setting-bool="diceShow"', yes('diceShow'), 'Show the dice rolls on Skills', 'Spoils some surprises.')}
            ${sw('data-setting-bool="chipRemove"', on('chipRemove'), '\u2715 on chips to take them off')}
            ${sw('data-setting-bool="blendsOn"', on('blendsOn'), 'Author blends on Story')}
            ${sw('data-setting-bool="authorStyle"', on('authorStyle'), 'Show how each author writes')}
            <p class="mw-seg-label">Story groups to show <small>tap one to hide it</small></p>
            <div class="mw-group-picks">${CATEGORIES.filter(([, , , , , k]) => k === 'story').map(([id, name, icon]) => `<button type="button" class="mw-group-pick ${settings().hiddenGroups.includes(id) ? '' : 'is-on'}" data-group-hide="${id}" aria-pressed="${settings().hiddenGroups.includes(id) ? 'false' : 'true'}">${icon} ${esc(name)}</button>`).join('')}</div>
            <p class="mw-fine">A hidden group leaves the Story page and search. Anything already on in it still reaches the story.</p>`)}
        ${card('launcher', '\u25c6', '#efd59c', 'Moods button', 'On this device', launchSettings())}
        <p class="mw-set-zone">For ${esc(whose)} in this chat</p>
        ${card('pins', '\u25c7', '#e8936f', 'Pins', words ? esc(words) : 'Nothing pinned', `
            <p class="mw-fine">Values stay where they are and can move again. ${esc(target()?.name ?? 'The character')}\u2019s pins include your Bonds meters and the board.</p>
            <div class="mw-actions mw-unpin-row"><button type="button" data-action="unpin-all" data-scope="char"${n?.char ? '' : ' disabled'}>Unpin ${esc(shortName(target()?.name ?? 'them'))}${n?.char ? ` (${n.char})` : ''}</button><button type="button" data-action="unpin-all" data-scope="user"${n?.user ? '' : ' disabled'}>Unpin ${esc(shortName(playerName()))}${n?.user ? ` (${n.user})` : ''}</button><button type="button" class="mw-danger" data-action="unpin-all" data-scope="all"${words ? '' : ' disabled'}>Unpin everything</button></div>`)}
        ${card('defaults', '\u2302', '#9fc0e8', 'Defaults for new chats', `Used for ${esc(whose)}\u2019s new chats`, `
            <div class="mw-actions"><button data-action="baseline">${ui.who === 'cast' ? 'Save the whole cast' : ui.who === 'user' ? 'Save persona default' : ui.who === 'story' ? 'Save story default' : 'Save character default'}</button><button data-action="reset">Clear unpinned moodlets</button></div>`)}
        ${card('fresh', '\u2715', '#e26d7a', 'Clear everything', `Every mood, trait, fact and more for ${esc(whose)}`, `
            <p class="mw-fine">Turns off every moodlet, trait, turn-on, fact, want, item and skill for ${esc(whose)} in this chat, and their relationships. Pins come off. Bonds meters, the board and saved defaults stay.</p>
            ${sw('data-keep-types', true, 'Keep personality types')}
            <div class="mw-actions"><button type="button" class="mw-danger" data-action="clear-everything">Clear everything</button>${state.lastCleared ? '<button type="button" data-action="clear-undo">\u21ba Bring it back</button>' : ''}</div>`)}
    </section>`;
}
// Every pin in this chat, for everyone in it. Values stay where they are; they just stop being
// held. Needs you set and board corrections go back to following the board. Saved defaults aren't touched.
function chatStates(meta) {
    return [...Object.values(meta?.characters ?? {}), meta?.user, meta?.story, ...Object.values(meta?.cast ?? {}).flat().map(p => p?.state)].filter(st => st && typeof st === 'object');
}
export function pinCounts() {
    const meta = ctx().chatMetadata?.[KEY]; if (!meta) return null;
    const b = cleanBoardMeta(meta.board);
    const count = st => Object.values(st?.pins ?? {}).filter(Boolean).length;
    const meters = Object.values(meta.bond ?? {}).reduce((n, bond) => n + Object.values(cleanBond(bond).pins).filter(v => v !== null).length, 0);
    const boardN = settings().boardPins ? Object.keys(b.needs).length + Object.keys(b.fix).length + b.keep.state.length + b.keep.physical.length : 0;
    return {
        char: Object.values(meta.characters ?? {}).reduce((n, st) => n + count(st), 0) + meters + boardN, user: count(meta.user),
        sliders: chatStates(meta).reduce((n, st) => n + Object.values(st.pins ?? {}).filter(Boolean).length, 0),
        meters: Object.values(meta.bond ?? {}).reduce((n, bond) => n + Object.values(cleanBond(bond).pins).filter(v => v !== null).length, 0),
        ...(settings().boardPins ? { needs: Object.keys(b.needs).length, fixes: Object.keys(b.fix).length, kept: b.keep.state.length + b.keep.physical.length } : { needs: 0, fixes: 0, kept: 0 }),
    };
}
export const pinWords = n => [[n.sliders, 'slider'], [n.meters, 'meter'], [n.needs, 'need you set', 'needs you set'], [n.fixes, 'board correction'], [n.kept, 'kept board tile']]
    .filter(([v]) => v).map(([v, one, many]) => `${v} ${v === 1 ? one : many ?? `${one}s`}`).join(', ');
// scope (2.0.62): 'all', 'char' (the characters, the Bonds meters and the board) or 'user' (you only).
export async function clearAllPins(scope = 'all') {
    const c = ctx(), meta = c.chatMetadata?.[KEY], n = pinCounts(); if (!meta || !n) return '';
    const states = scope === 'char' ? Object.values(meta.characters ?? {}) : scope === 'user' ? [meta.user].filter(Boolean) : chatStates(meta);
    for (const st of states) {
        let moved = false;
        for (const id of Object.keys(st.pins ?? {})) if (st.pins[id]) { st.pins[id] = false; moved = true; }
        if (moved) st.revision = (st.revision || 0) + 1;
    }
    if (scope !== 'user') {
        // A meter keeps the value it was pinned at, and later replies move it from there.
        for (const [key, raw] of Object.entries(meta.bond ?? {})) {
            const bond = cleanBond(raw, settings().bondTrack), ch = c.characters.find(x => `char:${x.avatar}` === key);
            for (const k of METERS) if (bond.pins[k] !== null) { const v = bond.pins[k]; bond.pins[k] = null; if (ch) setMeter(bond, k, v, bondList(ch)); }
            meta.bond[key] = bond;
        }
        const b = cleanBoardMeta(meta.board); b.needs = {}; b.fix = {}; b.keep = { state: [], physical: [] }; meta.board = b;
    }
    render(); await persist(); await syncPrompt();
    return scope === 'all' ? pinWords(n) : `${scope === 'user' ? n.user : n.char} pin${(scope === 'user' ? n.user : n.char) === 1 ? '' : 's'}`;
}
// ---- Clear everything for one person, with a way back ----
export async function clearEverything(keepTypes) {
    const meta = ctx().chatMetadata?.[KEY], me = personKeyOfSubject();
    await changeState(s => {
        const pairs = Object.fromEntries(Object.entries(meta?.pairs ?? {}).filter(([, p]) => (p?.members ?? []).includes(me)));
        s.lastCleared = { at: Date.now(), state: structuredClone({ ...s, history: [], lastCleared: null }), pairs: structuredClone(pairs) };
        const blank = freshState({});
        for (const id of Object.keys(s.moods)) { s.moods[id] = 0; s.pins[id] = false; }
        Object.assign(s, { causes: {}, shows: {}, prefs: {}, inventory: [], wants: [], relationships: [], skills: {}, skillPins: {}, skillXp: {}, reason: '', targets: blank.targets, loadout: [] });
        if (!keepTypes) Object.assign(s, { personality: blank.personality, enneagram: blank.enneagram });
        for (const id of Object.keys(pairs)) delete meta.pairs[id];
    });
}
export async function undoClear() {
    const meta = ctx().chatMetadata?.[KEY];
    await changeState(s => {
        const saved = s.lastCleared; if (!saved?.state) return;
        const history = s.history; Object.assign(s, saved.state, { history, lastCleared: null });
        for (const [id, p] of Object.entries(saved.pairs ?? {})) (meta.pairs ??= {})[id] = p;
    });
}
