// Who may see and do what. Used by the server to decide, and by the screens to show the right buttons.
// u is a person with space_kind and space_slug filled in.
//
// The four spaces: founders (founders only), core (founders and department heads),
// dept (a head's own team, plus the core team), campus (that campus, plus the core team).
// How big an event is: a film fest or 150+ people, a workshop, a small activity.
export const SIZES = ['major', 'minor', 'micro'];
export const isTeam = (u) => u.is_founder || u.space_kind === 'dept';
export const isCore = (u) => u.is_founder || (u.space_kind === 'dept' && u.pos === 'head');
const headOf = (u, slug) => u.is_founder || (u.space_slug === slug && u.pos === 'head');
export const canApprovePosts = (u) => headOf(u, 'content');
export const canApproveEvents = (u) => headOf(u, 'events');
export const canManageAll = (u) => headOf(u, 'people');
export const isCampusHead = (u) => u.space_kind === 'campus' && u.pos === 'campus_head';
export const isDeptHead = (u) => u.space_kind === 'dept' && u.pos === 'head';
export const canPropose = (u) => u.space_kind === 'campus' && ['campus_head', 'events_head'].includes(u.pos);
const home = (u, id) => !!u.space_id && u.space_id === id;

export const inSpace = (u, s) => u.is_founder || (s.kind !== 'founders' && (isCore(u) || (s.kind !== 'core' && home(u, s.id))));
export const seesEvent = (u, e) => isCore(u) || e.lead_id === u.id || home(u, e.space_id) || (e.shared || []).some((id) => home(u, id));
export const seesPost = (u, p) => isCore(u) || (p.space_id ? home(u, p.space_id) || u.space_slug === 'content' : isTeam(u));
export const picksIdeas = (u, p) => canApprovePosts(u) || (!!p.space_id && home(u, p.space_id) && ['campus_head', 'content_head'].includes(u.pos));
// Who you are shown. Founders and heads see everyone. Everyone else sees their own team, the founders,
// and the two heads who say yes to their posts and events. (People already on something shared with you are added in state.js.)
export const seesPerson = (u, p) => isCore(u) || p.id === u.id || p.is_founder || (!!u.space_id && (home(u, p.space_id) || canApprovePosts(p) || canApproveEvents(p)));
export const onTask = (u, t) => t.who === u.id || (t.helpers || []).includes(u.id);
// Founders and People Operations look after everyone. Other heads look after their own team.
export const manages = (u, p) => u.is_founder || (!p.is_founder && (canManageAll(u)
  || (home(u, p.space_id) && (isCampusHead(u) || (isDeptHead(u) && p.pos !== 'head')))));
