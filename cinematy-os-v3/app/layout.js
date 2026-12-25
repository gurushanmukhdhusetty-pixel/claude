import './globals.css';
export const metadata = { title: 'Cinematy OS', description: 'Where the Cinematy team works.', manifest: '/manifest.webmanifest', robots: { index: false, follow: false }, appleWebApp: { capable: true, title: 'Cinematy OS', statusBarStyle: 'black' }, icons: { icon: '/icon-192.png', apple: '/icon-192.png' } };
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#000000' };
// Sets light or dark before the first paint, so the screen never flashes.
const theme = `(function(){var m=matchMedia('(prefers-color-scheme: dark)');window.__theme=function(){var t;try{t=localStorage.getItem('cos-theme')}catch(e){}document.documentElement.dataset.theme=t==='dark'||t==='light'?t:m.matches?'dark':'light'};window.__theme();m.addEventListener('change',window.__theme);try{if(sessionStorage.getItem('cos-seen'))document.documentElement.dataset.seen=''}catch(e){}if(/Android/.test(navigator.userAgent))addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__inst=e;dispatchEvent(new Event('cos-inst'))})})()`;
export default function Layout({ children }) {
  return <html lang="en-IN" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: theme }} /></head><body>{children}</body></html>;
}
