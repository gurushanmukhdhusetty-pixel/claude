// What Cinematy OS keeps and why. Public, because Google asks for it before Meet links can be switched on. Keep it true when the app changes.
export const metadata = { title: 'Privacy · Cinematy OS' };
const PARTS = [
  ['Who it’s for', ['Cinematy OS is a private work tool for the Cinematy team. There is no public sign-up. A founder or a team head creates each login.']],
  ['What we keep', ['Your name, role, team and username, and a phone number or email if one is added.', 'Your password, only in a scrambled form that nobody can read back.', 'The work you put in: tasks, events, posts, notes, docs, sheets, comments, meetings and minutes.', 'If you turn on notifications, the address your browser gives us to reach that device.']],
  ['What we use it for', ['To run the team’s work and to send you the notifications and reminders you switched on. We don’t sell it, show ads or track you across other sites.']],
  ['Who can see it', ['People on the team, based on their role. A space you can’t open isn’t shown to you. The founders can see everything.', 'The app and its database run on Vercel and Neon, who store the data for us. Notifications travel through your browser’s own service, such as Google’s or Apple’s.']],
  ['Google Meet', ['A founder can connect one Google account so new meetings get a Meet link. Cinematy OS asks Google for one permission: to create meeting spaces and manage the ones it created.', 'It can’t read that account’s email, calendar, contacts or files, or its other meetings.', 'We keep the access key Google gives us, encrypted, and use it only to make Meet links. The links are saved with the meeting. We don’t share Google data with anyone else, use it for ads or use it to train AI.', 'A founder can press Disconnect on the Meetings page to delete the key, or remove Cinematy OS from the account’s Google settings.', 'Our use of information from Google APIs follows the Google API Services User Data Policy, including its Limited Use requirements.']],
  ['On your device', ['One cookie keeps you signed in. A few choices, such as light or dark, are saved in your browser.']],
  ['Changing or deleting it', ['You can change your own details in the app. Deleted items are hidden first so they can be brought back. To see what we hold about you, or to have it erased for good, ask a founder of Cinematy.']],
];
export default function Privacy() {
  return <main className="legal"><a href="/">Cinematy OS</a><h1>Your <i>privacy</i></h1><p>Last updated 23 December 2026</p>
    {PARTS.map(([title, lines]) => <section key={title}><h2>{title}</h2>{lines.map((x) => <p key={x}>{x}</p>)}</section>)}</main>;
}
