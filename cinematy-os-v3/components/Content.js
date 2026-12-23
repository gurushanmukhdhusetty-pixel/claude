'use client';
import { useState } from 'react';
import { useStore, useKept, dayMon, daysTo, plural, today, host } from './lib';
import { flow } from './motion';
import { A, AddBtn, Auto, RichAuto, Btn, Calendar, Comments, Empty, Face, Faces, Head, Icon, Path, PersonSelect, Sec, Tabs, Who } from './ui';
import { Select } from './Select';
import { Ask } from './Today';
import { plain } from '@/lib/md';

const KINDS = ['Reel', 'Post', 'Carousel', 'Story', 'Podcast', 'Other'];
export function Ideas({ list, space }) {
  const { S, act, go, open } = useStore(), a = [...list].sort((x, y) => y.backs.length - x.backs.length || y.created_at.localeCompare(x.created_at));
  if (!a.length) return <Empty act={<Btn kind="dark" icon="plus" onClick={() => open({ add: { kind: 'post', space_id: space } })}>Add an idea</Btn>}>No ideas yet. Anyone can add one, even half an idea.</Empty>;
  return <ul className="ideas">{a.map((p) => { const mine = p.backs.includes(S.me.id); return <li key={p.id}><A to={`/content/${p.id}`} className="idea"><small>{p.kind}</small><h3>{p.title}</h3>{p.idea && <p>{plain(p.idea)}</p>}<span>{S.person[p.created_by]?.first && `From ${S.person[p.created_by].first}`}</span></A>
    <div><button type="button" className={`back ${mine ? 'on' : ''}`} aria-pressed={mine} onClick={() => act({ op: 'back', id: p.id })}><Icon n="heart" s={17} />{p.backs.length || ''}<span>{mine ? 'Backed' : 'Back it'}</span></button>{S.can.pick(p) && <Btn kind="dark" onClick={() => act({ op: 'stage', id: p.id, stage: S.stages[0] }, { ok: `Moved to ${S.stages[0]}` })}>Make this</Btn>}</div></li>; })}</ul>;
}
export function Works({ list, space }) {
  const { S, act, go, open, path } = useStore(), [over, setOver] = useState(null), [at, setAt] = useKept('stage ' + path, () => S.stages.find((s) => list.some((p) => p.stage === s)) || S.stages[0]);
  const drop = (e, stage) => { e.preventDefault(); setOver(null); const p = S.post[e.dataTransfer.getData('text')]; if (p && p.stage !== stage) act({ op: 'stage', id: p.id, stage }, { ok: `Moved to ${stage}` }); };
  return <><div className="stage-tabs"><Tabs label="Stage" value={at} onChange={setAt} items={S.stages.map((s) => [s, s, list.filter((p) => p.stage === s).length])} /></div>
    <div className="works" style={{ '--n': S.stages.length }}>{S.stages.map((s) => { const a = list.filter((p) => p.stage === s); return <section key={s} className={`col ${over === s ? 'over' : ''} ${at === s ? 'at' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(s); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(null); }} onDrop={(e) => drop(e, s)}><h3>{s}<span>{a.length || ''}</span></h3>
      {a.map((p) => <article key={p.id} data-f={p.id} draggable onDragStart={(e) => e.dataTransfer.setData('text', p.id)}><A to={`/content/${p.id}`} className={`card ${p.approval === 'changes' ? 'fix' : ''}`} draggable={false}><small>{p.kind}{p.space_id && !space ? ` · ${S.spaces[p.space_id].name}` : ''}</small><b>{p.title}</b>{p.approval === 'changes' && <em>Change asked</em>}{s === 'Review' && <em>With the Head of Content</em>}<span>{p.who ? <Who id={p.who} /> : <span className="nobody">Nobody yet</span>}{p.date && <time className={daysTo(p.date) < 0 ? 'late' : ''}>{dayMon(p.date)}</time>}</span></A></article>)}
      {!a.length && <p className="quiet">{over === s ? 'Drop here' : 'Empty'}</p>}</section>; })}</div>
    {S.can.posts && !space && <Btn kind="quiet" icon="edit" onClick={() => open({ stages: true })}>Change the stages</Btn>}</>;
}
function Posted({ list }) {
  const { S } = useStore(), a = [...list].sort((x, y) => (y.posted_at || '').localeCompare(x.posted_at || ''));
  return a.length ? <ul className="box rows">{a.map((p) => <li key={p.id}><A to={`/content/${p.id}`}><span><b>{p.title}</b><small>{p.kind}{p.posted_at && ` · ${dayMon(p.posted_at.slice(0, 10))}`}</small></span></A>{p.live_url && <a href={p.live_url} target="_blank" rel="noreferrer" className="out">Open post</a>}</li>)}</ul> : <Empty>Finished posts are kept here with their links.</Empty>;
}
export function ContentView({ space }) {
  const { S, open, path } = useStore(), list = S.posts.filter((p) => (p.space_id || null) === (space || null));
  const g = (f) => list.filter(f), ideas = g((p) => p.stage === 'Idea'), works = g((p) => S.stages.includes(p.stage)), posted = g((p) => p.stage === 'Posted');
  const [v, setV] = useKept('content ' + path, works.length || !ideas.length ? 'works' : 'ideas');
  const items = [...list.filter((p) => p.date).map((p) => ({ id: p.id, date: p.date, label: p.title, to: `/content/${p.id}`, tone: p.stage === 'Posted' ? 'was' : p.approval === 'ok' ? 'event' : 'post' })), ...S.events.filter((e) => e.date && e.status === 'on' && (!space || e.space_id === space || !e.space_id)).map((e) => ({ id: e.id, date: e.date, label: e.name, to: `/events/${e.id}`, icon: e.size, tone: 'faint' })), ...(space ? S.taken.map((t) => ({ ...t, label: 'Date taken', tone: 'taken' })) : [])];
  return <><div className="bar"><Tabs label="View" value={v} onChange={setV} items={[['ideas', 'Ideas', ideas.length], ['works', 'In the works', works.length], ['cal', 'Calendar'], ['posted', 'Posted']]} />{v === 'cal' && <p className="key"><i className="event" />Approved<i className="post" />In the works<i className="faint" />Event</p>}</div>
    {v === 'ideas' ? <Ideas list={ideas} space={space} /> : v === 'works' ? <Works list={works} space={space} /> : v === 'cal' ? <Calendar items={items} onAdd={(date) => open({ add: { kind: 'post', date, space_id: space } })} empty="Nothing planned this month." /> : <Posted list={posted} />}</>;
}
export function ContentSpace({ space }) {
  const { S, open, act, go } = useStore(), wait = S.can.posts ? S.posts.filter((p) => p.stage === 'Review') : [];
  if (!S.can.team) { const mine = S.spaces[S.can.campus()]; return mine ? <><Head title={<>Make <i>something</i></>} sub={`Content for ${mine.name}.`}><AddBtn label="Add idea" onClick={() => open({ add: { kind: 'post', space_id: mine.id } })} /></Head><ContentView space={mine.id} /></> : <><Head title="Content" /><Empty>You’ll see content here once you’re added to a team.</Empty></>; }
  return <><Head title={<>Make <i>something</i></>} sub="From a first idea to a post on Cinematy’s Instagram."><AddBtn label="Add idea" onClick={() => open({ add: { kind: 'post' } })} /></Head>
    {wait.length > 0 && <Sec title="Needs your yes" count={wait.length} className="needs"><ul className="asks">{wait.map((p) => <Ask key={p.id} title={p.title} meta={`${p.kind}${p.space_id ? ' from ' + S.spaces[p.space_id].name : ''}${p.date ? ' · ' + dayMon(p.date) : ''}`} onOpen={() => go(`/content/${p.id}`)} onYes={() => act({ op: 'review', id: p.id, yes: true }, { ok: 'Approved. It’s ready to schedule.' })} />)}</ul></Sec>}
    <ContentView space={null} /></>;
}

const Part = ({ n, title, hint, now, children }) => <section className={`box part ${now ? 'now' : ''}`}><div><h2>{title}</h2><p>{hint}</p></div><div className="part-b">{children}</div></section>;
export function PostPage({ id }) {
  const { S, act, go, say } = useStore(), p = S.post[id], [note, setNote] = useState(null), [link, setLink] = useState('');
  if (!p) return <><Head title="Not here" back={['/content', 'Content']} /><Empty>This post was deleted, or it isn’t shared with you.</Empty></>;
  const all = S.allStages, at = all.indexOf(p.stage), next = all[at + 1], review = all.indexOf('Review'), set = (data) => act({ op: 'set', kind: 'post', id, data }), a = { kind: 'post', id };
  const to = (stage, x = {}) => act({ op: 'stage', id, stage, ...x }, { ok: stage === 'Review' ? 'Sent for approval' : `Moved to ${stage}` });
  const home = p.space_id ? S.spaces[p.space_id] : null, events = S.events.filter((e) => ['on', 'asked'].includes(e.status) || e.id === p.event_id);
  const path = all.map((name, i) => ({ name, at: p.stage === 'Posted' || i < at ? 'done' : i === at ? 'now' : 'later' }));
  return <><A to={home && S.can.team ? S.spaceTo(home) : '/content'} className="backlink"><Icon n="back" s={16} />{home ? home.name : 'Content'}</A>
    <header className="post-h"><Auto {...a} field="title" line label="Title" className="title" /><div className="box"><Path items={path} onPick={(x) => x.name !== p.stage && to(x.name)} /></div></header>
    {p.stage === 'Review' && <div className="banner"><div><b>{S.can.posts ? 'This needs your yes' : 'Waiting for the Head of Content'}</b><p>{S.can.posts ? 'Read the caption and open the video, then decide.' : 'You’ll see it here and on Today once it’s approved or needs a change.'}</p></div>{S.can.posts && (note === null ? <span><Btn kind="line" onClick={() => flow(() => setNote(''))}>Ask for changes</Btn><Btn kind="dark" icon="check" onClick={() => act({ op: 'review', id, yes: true }, { ok: 'Approved' })}>Approve</Btn></span> : <span className="why"><input autoFocus value={note} onChange={(e) => setNote(e.target.value)} placeholder="What should change?" aria-label="What should change" /><Btn kind="quiet" onClick={() => flow(() => setNote(null))}>Cancel</Btn><Btn kind="dark" onClick={async () => { if (await act({ op: 'review', id, yes: false, note }, { ok: 'Sent back with your note' })) setNote(null); }}>Send</Btn></span>)}</div>}
    {p.approval === 'changes' && p.stage !== 'Review' && <div className="banner fix"><div><b>Change asked</b><p>{p.reply}</p></div></div>}
    {p.stage === 'Idea' && <div className="banner"><div><b>{p.backs.length ? `${plural(p.backs.length, 'person', 'people')} backed this` : 'This is an idea'}</b><p>{S.can.pick(p) ? 'Pick it if you want it made.' : 'The Head of Content picks what gets made. Back it if you like it.'}</p></div><span><Btn kind="line" icon="heart" onClick={() => act({ op: 'back', id })}>{p.backs.includes(S.me.id) ? 'Backed' : 'Back it'}</Btn>{S.can.pick(p) && <Btn kind="dark" onClick={() => to(S.stages[0])}>Make this</Btn>}</span></div>}
    <div className="two post"><div className="parts">
      <Part title="Idea" hint="What is it, in a line or two?" now={p.stage === 'Idea'}><RichAuto {...a} field="idea" rows={3} label="Idea" placeholder="The hook, the feeling, a reference link" /></Part>
      <Part title="Script" hint="Lines, shots, on-screen text." now={p.stage === 'Script'}><RichAuto {...a} field="script" rows={6} label="Script" placeholder="Write or paste the script" /></Part>
      <Part title="Shoot" hint="When, where and who’s there." now={p.stage === 'Shoot'}><div className="grid2"><label><span>Date</span><Auto {...a} field="shoot_date" line type="date" label="Shoot date" /></label><label><span>Place</span><Auto {...a} field="shoot_place" line placeholder="Where" /></label></div><label><span>Who’s needed</span><Auto {...a} field="crew" line placeholder="Camera, actors, sound" /></label></Part>
      <Part title="Edit" hint="Who’s cutting it, and the file." now={p.stage === 'Edit'}><div className="grid2"><label><span>Editor</span><PersonSelect value={p.editor} on={{ post: p }} onChange={(editor) => set({ editor })} aria-label="Editor" /></label><label><span>Drive link</span><Auto {...a} field="drive" line type="url" placeholder="Paste the link" /></label></div>{p.drive && <a className="out" href={p.drive} target="_blank" rel="noreferrer">Open the file</a>}</Part>
      <Part title="Caption" hint="Exactly what goes on Instagram." now={['Review', 'Scheduled'].includes(p.stage)}><Auto {...a} field="caption" rows={4} placeholder="Write the caption with hashtags" />{p.caption && <Btn kind="quiet" icon="copy" onClick={async () => { try { await navigator.clipboard.writeText(p.caption); say('Caption copied'); } catch { say('Your browser blocked copying.'); } }}>Copy caption</Btn>}</Part>
      {(at > review || p.live_url) && <Part title="Posted" hint="Paste the Instagram link once it’s live." now={p.stage === 'Scheduled'}><Auto {...a} field="live_url" line type="url" placeholder="https://instagram.com/…" />{p.live_url && <a className="out" href={p.live_url} target="_blank" rel="noreferrer">Open post</a>}</Part>}
    </div><aside className="box facts">
      <label><span>Who’s making it</span><PersonSelect value={p.who} on={{ post: p }} onChange={(who) => set({ who })} aria-label="Who’s making it" /></label>
      <label><span>Goes up on</span><Auto {...a} field="date" line type="date" label="Date it goes up" /></label>
      <label><span>Type</span><Select value={p.kind} onChange={(e) => set({ kind: e.target.value })}>{KINDS.map((k) => <option key={k}>{k}</option>)}</Select></label>
      <label><span>For an event</span><Select value={p.event_id || ''} onChange={(e) => set({ event_id: e.target.value || null })}><option value="">Not for an event</option>{events.map((e) => <option key={e.id} value={e.id} data-icon={e.size}>{e.name}</option>)}</Select></label>
      {next && p.stage !== 'Idea' && (p.stage !== 'Review' || p.approval === 'ok') && <Btn kind="red big" onClick={() => to(next)}>{next === 'Review' ? 'Send for approval' : next === 'Posted' ? 'It’s posted' : `Move to ${next}`}</Btn>}
    </aside><div className="post-talk"><Sec title="Comments"><Comments kind="post" id={id} on={{ post: p }} /></Sec>
      <Btn kind="quiet" icon="trash" onClick={() => { act({ op: 'remove', kind: 'post', id }, { ok: 'Post deleted', undo: { op: 'remove', kind: 'post', id, undo: true } }); go(home && S.can.team ? S.spaceTo(home) : '/content'); }}>Delete post</Btn></div></div></>;
}
