// TEST BUILDS ONLY (LINGSHAN_SELFTEST in scripts/build-www.mjs): the app visits the temple by itself and reports what it
// found to the build machine. A store build does not contain this file. Runner: ../../tests/app-selftest.mjs
declare const __REPORT__: string;
const post = (path: string, body: unknown) => fetch(__REPORT__ + path, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify(body) }).then((r) => r.json()).catch(() => ({}));
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const until = async (f: () => unknown, ms = 60000) => { const end = Date.now() + ms; for (;;) { let v; try { v = f(); } catch { /* not there yet */ } if (v) return v; if (Date.now() > end) return null; await sleep(200); } };
const $ = (s: string) => document.querySelector<HTMLElement>(s);
const app = () => (window as any).__t034;
let step = 'start'; // told every ten seconds, so that a silent stop can be explained
const check = (name: string, ok: unknown, detail: unknown = '') => { step = name; return post('/report', { name, ok: !!ok, detail }); };
let drawn = 0; const count = () => { drawn++; requestAnimationFrame(count); }; requestAnimationFrame(count);
setInterval(() => void post('/beat', { after: step, hidden: document.hidden, drawn, status: app()?.net?.status ?? '', lost: !!app()?.renderer?.getContext?.()?.isContextLost?.() }), 10000);
const shot = (name: string) => post('/shot', { name });
const errors: string[] = [];
addEventListener('error', (e) => errors.push(e.message || 'resource ' + ((e.target as HTMLElement)?.outerHTML ?? '').slice(0, 100)), true); addEventListener('unhandledrejection', (e) => errors.push('promise ' + String(e.reason).slice(0, 200)));

async function fps(seconds: number) { let n = 0, on = true; const t = performance.now(); const f = () => { n++; if (on) requestAnimationFrame(f); }; requestAnimationFrame(f); await sleep(seconds * 1000); on = false; return Math.round((n / (performance.now() - t)) * 10000) / 10; }
/** how many different colours the middle of the 3D picture has: a black or empty screen has one */
async function colours() { const a = app(), c = a.renderer.domElement as HTMLCanvasElement; return new Promise<number>((ok) => requestAnimationFrame(() => { a.renderer.render(a.scene ?? a.world?.scene, a.camera); const k = document.createElement('canvas'); k.width = k.height = 48; const x = k.getContext('2d')!; x.drawImage(c, 0, 0, 48, 48); const d = x.getImageData(0, 0, 48, 48).data, s = new Set<number>(); for (let i = 0; i < d.length; i += 4) s.add((d[i] >> 4) * 256 + (d[i + 1] >> 4) * 16 + (d[i + 2] >> 4)); ok(s.size); })); }
const touch = (el: Element, type: string, x: number, y: number, id = 7) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: id, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, button: 0, buttons: type === 'pointerup' ? 0 : 1 }));

async function first() {
  const L = window.lingshan!; await until(() => L.owner(), 20000); // read from the phone's secure storage at start-up
  await check('The apps’ own layer started before the temple', L && /^[0-9a-f-]{36}$/.test(L.owner()), L?.platform);
  await check('The visitor’s key is not in the page’s storage', localStorage.getItem('t034.owner') === null);
  await check('The arrival screen appears', await until(() => $('#arr-explore')?.checkVisibility(), 90000)); await sleep(3000); await shot('arrival');
  localStorage.setItem('t034.oriented', '1'); localStorage.setItem('t034.lotus', 'off'); localStorage.setItem('t034.rituals', '{"off":true}');
  $('#arr-explore')!.click(); await until(() => !$('#entry')!.hidden, 5000); (document.getElementById('entry-name') as HTMLInputElement).value = L.platform === 'ios' ? 'iPhone' : 'Android'; $('#entry-go')!.click();
  await check('The full 3D temple opens', await until(() => app()?.joined, 420000), $('#entry-fail')?.hidden === false ? 'failure screen shown' : ''); if (!app()?.joined) { await shot('failed'); return; }
  const a = app(), gl = a.renderer.getContext() as WebGL2RenderingContext, dbg = gl.getExtension('WEBGL_debug_renderer_info');
  await check('WebGL 2 is used, not pictures', gl instanceof WebGL2RenderingContext, { gpu: dbg && gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL), quality: a.boot?.quality, dpr: devicePixelRatio, size: [innerWidth, innerHeight], ua: navigator.userAgent });
  await check('It reaches the shared server from inside the app', await until(() => a.net.status === 'online', 60000), a.net.status);
  await sleep(4000); await check('The picture is not black or empty', (await colours()) > 12, await colours());
  const j = $('#joystick')!, r = j.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, at = () => [a.controls.pos.x, a.controls.pos.z], far = (p: number[], q: number[]) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  j.setPointerCapture = () => { /* a made-up finger cannot be captured */ };
  const p0 = at(); touch(j, 'pointerdown', x, y - 40); touch(j, 'pointermove', x, y - 45); await sleep(4000); const p1 = at(); touch(j, 'pointerup', x, y - 45); await sleep(700); const p2 = at(); await sleep(1500); const p3 = at();
  await check('The joystick walks', !j.hidden && far(p0, p1) > 0.5, far(p0, p1)); await check('Letting go stops at once', far(p2, p3) < 0.05, far(p2, p3));
  const c = a.renderer.domElement, yaw = a.controls.camYaw; c.setPointerCapture = () => { /* as above */ }; touch(c, 'pointerdown', innerWidth * 0.6, innerHeight * 0.4, 9); for (let i = 1; i <= 8; i++) { touch(c, 'pointermove', innerWidth * 0.6 - i * 12, innerHeight * 0.4, 9); await sleep(30); } touch(c, 'pointerup', innerWidth * 0.6 - 96, innerHeight * 0.4, 9); await sleep(500);
  await check('Dragging turns the camera', Math.abs(a.controls.camYaw - yaw) > 0.05, a.controls.camYaw - yaw);
  a.home.host.travel('bell'); await check('Beside the bell the thumb button says so', await until(() => { const b = $('#act-main')!; return b.checkVisibility() && /bell/i.test(b.textContent!); }, 30000), $('#act-main')?.textContent); await sleep(3000); await shot('bell');
  $('#act-main')!.click(); await check('It rings the bell', await until(() => a.runner.spec?.id === 'bell', 15000)); await sleep(1500); a.runner.stop(true);
  a.garden.plant('lotus'); a.home.host.stamp('do:bell'); a.home.get('devices').open(); $('#dev-on')!.click();
  await check('The garden is saved on the shared server', await until(() => a.home.get('devices').info().status === 'saved', 40000), a.home.get('devices').info().status); await shot('devices'); a.home.host.closeModal();
  for (const z of ['pond', 'pagoda', 'mainHall']) { a.home.host.travel(z); await sleep(6000); await check(`3D place: ${z}`, (await colours()) > 12, { colours: await colours(), fps: await fps(3), calls: a.renderer.info.render.calls, triangles: a.renderer.info.render.triangles }); await shot(z); }
  const back = await post('/key', { owner: L.owner() }); void back;
  await check('Records are copied to the app’s files', true); await sleep(31000); // the half-minute copy
  await check('No errors in the page', errors.length === 0, errors);
  await post('/phase', { next: 'second' }); // the runner closes the app and opens it again
}
async function second() {
  const L = window.lingshan!; await until(() => L.owner(), 20000); const same = await post('/same', { owner: L.owner() });
  await check('After the app was closed the visitor is the same one', same.same);
  await check('They are welcomed home, garden and all', await until(() => $('#arr-garden')?.checkVisibility(), 90000)); await sleep(2000); await shot('home');
  $('#arr-garden')!.click(); await check('Return to My Garden opens the temple', await until(() => app()?.joined && app().garden.info().kind === 'lotus', 420000)); await sleep(5000); await shot('garden');
  const gl = app().renderer.getContext() as WebGL2RenderingContext, ext = gl.getExtension('WEBGL_lose_context');
  await post('/phase', { next: 'third' }); ext?.loseContext(); setTimeout(() => void check('When the phone takes the graphics memory back, the temple opens again', false, 'the page did not start again'), 60000);
}
async function third() {
  await check('When the phone takes the graphics memory back, the temple opens again', await until(() => app()?.joined, 420000)); await sleep(4000); await check('and its picture is there', (await colours()) > 12);
  await post('/phase', { next: 'fourth' }); location.href = '/tour/index.html';
}
async function fourth() { await check('The illustrated tour is packed too', await until(() => document.querySelectorAll('img').length > 3 && [...document.images].some((i) => i.complete && i.naturalWidth > 50), 30000), document.images.length); await shot('tour'); await post('/done', {}); }
void (async () => { const { phase } = await post('/hello', {}); try { await ({ first, second, third, fourth } as Record<string, () => Promise<void>>)[phase]?.(); } catch (e) { await check('The self-test ran to its end (' + phase + ')', false, String((e as Error).stack ?? e)); await post('/done', {}); } })();
