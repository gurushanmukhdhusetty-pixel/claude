// Who may see and do what. Used by the server to decide, and by the screens to show the right buttons.
// u is a person with space_kind and space_slug filled in.
//
// The four spaces: founders (founders only), core (founders and department heads),
// dept (a head's own team, plus the core team), campus (that campus, plus the core team).
// How big an event is: a film fest or 150+ people, a workshop, a small activity.
export const SIZES = ['major', 'minor', 'micro'];
export const POSTS = { dept: ['head', 'member'], campus: ['campus_head', 'events_head', 'content_head', 'member'] };
// Some people have two roles, like a head who is also on a campus. The second one (also) counts only after a founder says yes.
export const second = (p) => (p.also || []).filter((a) => a.ok);
export const roles = (p) => [p, ...second(p)];
const any = (u, f) => u.is_founder || roles(u).some(f);
// Core access: a member who can open everything the core team can, until a day or until a founder ends it.
// It ends by itself, because the day is checked every time. Days are India's.
export const day = (t = Date.now()) => new Date(t + 198e5).toISOString().slice(0, 10);
export const guest = (p) => !!p.core?.ok && (!p.core.until || p.core.until >= day());
// Heads say yes to things and look after people. Core access never gives that.
export const isHead = (u) => any(u, (r) => r.space_kind === 'dept' && r.pos === 'head');
export const isTeam = (u) => guest(u) || any(u, (r) => r.space_kind === 'dept');
export const isCore = (u) => isHead(u) || guest(u);
const headOf = (u, slug) => any(u, (r) => r.space_slug === slug && r.pos === 'head');
export const canApprovePosts = (u) => headOf(u, 'content');
export const canApproveEvents = (u) => headOf(u, 'events');
export const canManageAll = (u) => headOf(u, 'people');
const campusHead = (r) => r.space_kind === 'campus' && r.pos === 'campus_head', deptHead = (r) => r.space_kind === 'dept' && r.pos === 'head';
const proposes = (r) => r.space_kind === 'campus' && ['campus_head', 'events_head'].includes(r.pos);
export const isCampusHead = (u) => roles(u).some(campusHead);
export const isDeptHead = (u) => roles(u).some(deptHead);
export const canPropose = (u) => roles(u).some(proposes);
export const proposesFor = (u, id) => !!id && roles(u).some((r) => proposes(r) && r.space_id === id);
export const home = (u, id) => !!id && roles(u).some((r) => r.space_id === id);
// The campus someone adds things to: the one they asked for if it's theirs, or else their own.
export const campusOf = (u, want, f = () => true) => roles(u).filter((r) => r.space_kind === 'campus' && f(r)).map((r) => r.space_id).sort((a, b) => (b === want) - (a === want))[0] || null;
export const proposeCampus = (u, want) => campusOf(u, want, proposes);
// Teams whose head this person is, so they can add people there.
export const leads = (u, id) => !!id && roles(u).some((r) => r.space_id === id && (campusHead(r) || deptHead(r)));
export const shares = (u, p) => roles(p).some((r) => home(u, r.space_id));

export const inSpace = (u, s) => u.is_founder || (s.kind !== 'founders' && (isCore(u) || (s.kind !== 'core' && home(u, s.id))));
export const seesEvent = (u, e) => isCore(u) || e.lead_id === u.id || home(u, e.space_id) || (e.shared || []).some((id) => home(u, id));
export const seesPost = (u, p) => isCore(u) || (p.space_id ? home(u, p.space_id) || roles(u).some((r) => r.space_slug === 'content') : isTeam(u));
export const picksIdeas = (u, p) => canApprovePosts(u) || (!!p.space_id && roles(u).some((r) => r.space_id === p.space_id && ['campus_head', 'content_head'].includes(r.pos)));
// Who you are shown. Founders and heads see everyone. Everyone else sees their own team, the founders,
// and the two heads who say yes to their posts and events. (People already on something shared with you are added in state.js.)
export const seesPerson = (u, p) => isCore(u) || p.id === u.id || p.is_founder || (roles(u).some((r) => r.space_id) && (shares(u, p) || canApprovePosts(p) || canApproveEvents(p)));
export const onTask = (u, t) => t.who === u.id || (t.helpers || []).includes(u.id);
// Founders and People Operations look after everyone. Other heads look after their own team,
// but not someone who can open more than they can: their login would open that too.
export const manages = (u, p) => u.is_founder || (!p.is_founder && (canManageAll(u)
  || (!second(p).length && (isHead(u) || !guest(p)) && roles(u).some((r) => r.space_id && r.space_id === p.space_id && (campusHead(r) || (deptHead(r) && p.pos !== 'head'))))));
// Who can ask for someone to get a second role: heads, and a campus head for their own campus. A founder says yes.
export const asksRole = (u, space_id) => isHead(u) || leads(u, space_id);

// A meeting belongs to an event, a space, or just the people in it. Founders can open all of them.
export const seesMeeting = (u, m, e, s) => u.is_founder || m.created_by === u.id || m.people.includes(u.id) || (!!m.open && isCore(u)) || (!!e && seesEvent(u, e)) || (!!s && inSpace(u, s));
// A meeting open to the core team: any head, founder or person with core access can add themselves to it.
export const mayJoin = (u, m) => !!m.open && !m.gone && isCore(u) && !m.people.includes(u.id);
// Everyone invited sees the tasks that came out of a meeting, and can add to them.
export const inMeeting = (u, m) => !!m && !m.gone && (m.people.includes(u.id) || m.created_by === u.id);
export const runsMeeting = (u, m, e) => u.is_founder || m.created_by === u.id || (isCore(u) && !!(m.event_id || m.space_id)) || (!!e && e.lead_id === u.id) || leads(u, m.space_id);
// What can be switched off, one by one. A reminder someone sets for themselves always comes.
export const MUTES = [['tasks', 'Tasks given to me'], ['talk', 'Comments and tags'], ['yes', 'Approvals and answers'], ['meet', 'Meetings'], ['morning', 'Morning summary, 8:30 am']];
export const EVERY = [['', 'Once'], ['week', 'Every week'], ['two', 'Every 2 weeks'], ['month', 'Every month']];
