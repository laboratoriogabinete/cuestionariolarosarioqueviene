import { Q } from './questions.js';
import { firebaseConfig } from './firebase-config.js';

export const NQ = Q.length, NO = 4, SHARDS = 5;
export const demoMode = !firebaseConfig || !firebaseConfig.apiKey || firebaseConfig.apiKey.startsWith('PEGAR');
const emptyCounts = () => Q.map(() => [0, 0, 0, 0]);
let _api;
export async function getApi() { return _api || (_api = demoMode ? mockApi() : await fbApi()); }

/* ---------------- MODO DEMO (sin Firebase): todo en el navegador ---------------- */
function mockApi() {
  const KEY = 'tm_mock_v1', ch = new BroadcastChannel('tm_mock'), subs = new Set(), csubs = new Set();
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { counts: emptyCounts(), control: { q: 0, revealed: true, epoch: 0 } }; } catch (e) { return { counts: emptyCounts(), control: { q: 0, revealed: true, epoch: 0 } }; } };
  const write = s => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} ch.postMessage(1); fire(); };
  const fire = () => { const s = read(); subs.forEach(f => f(s.counts)); csubs.forEach(f => f(s.control)); };
  ch.onmessage = fire; addEventListener('storage', fire);
  return {
    demo: true,
    async vote(q, o) { const s = read(); s.counts[q][o]++; write(s); },
    async getCounts(q) { return read().counts[q]; },
    subscribeCounts(cb) { subs.add(cb); cb(read().counts); return () => subs.delete(cb); },
    subscribeControl(cb) { csubs.add(cb); cb(read().control); return () => csubs.delete(cb); },
    async getControl() { return read().control; },
    async setControl(c) { const s = read(); s.control = { ...s.control, ...c }; write(s); },
    async resetAll() { const s = read(); s.counts = emptyCounts(); s.control = { q: 0, revealed: true, epoch: Date.now() }; write(s); },
    async simulate() { const s = read(); Q.forEach((q, i) => { for (let n = 0; n < 200; n++) { const sum = q.w.reduce((a, b) => a + b, 0); let r = Math.random() * sum, k = 0; while (r > q.w[k]) { r -= q.w[k]; k++; } s.counts[i][k]++; } }); write(s); },
    async login() { return true; }, async loginGoogle() { return true; }, onAuth(cb) { cb({ email: 'demo' }); }, async logout() {}
  };
}

/* ---------------- FIREBASE (Firestore) ---------------- */
async function fbApi() {
  const V = '10.14.1', B = `https://www.gstatic.com/firebasejs/${V}/`;
  const [{ initializeApp }, fs, au] = await Promise.all([import(B + 'firebase-app.js'), import(B + 'firebase-firestore.js'), import(B + 'firebase-auth.js')]);
  const app = initializeApp(firebaseConfig), db = fs.getFirestore(app), auth = au.getAuth(app);
  const aggregate = docs => { const c = emptyCounts(); docs.forEach(d => { const m = /^q(\d+)_s(\d+)$/.exec(d.id); if (!m || !c[+m[1]]) return; const x = d.data(); for (let o = 0; o < NO; o++) c[+m[1]][o] += x['c' + o] || 0; }); return c; };
  const ctl = fs.doc(db, 'control', 'state');
  return {
    demo: false,
    async vote(q, o) { const k = Math.floor(Math.random() * SHARDS); await fs.updateDoc(fs.doc(db, 'counts', `q${q}_s${k}`), { ['c' + o]: fs.increment(1) }); },
    async getCounts(q) { const snaps = await Promise.all(Array.from({ length: SHARDS }, (_, k) => fs.getDoc(fs.doc(db, 'counts', `q${q}_s${k}`)))); return aggregate(snaps.filter(s => s.exists()).map(s => ({ id: s.id, data: () => s.data() })))[q]; },
    subscribeCounts(cb) { return fs.onSnapshot(fs.collection(db, 'counts'), s => cb(aggregate(s.docs))); },
    subscribeControl(cb) { return fs.onSnapshot(ctl, s => cb(s.exists() ? s.data() : { q: 0, revealed: true, epoch: 0 })); },
    async getControl() { const s = await fs.getDoc(ctl); return s.exists() ? s.data() : { q: 0, revealed: true, epoch: 0 }; },
    async setControl(c) { await fs.setDoc(ctl, c, { merge: true }); },
    async resetAll() { const b = fs.writeBatch(db); for (let q = 0; q < NQ; q++) for (let k = 0; k < SHARDS; k++) b.set(fs.doc(db, 'counts', `q${q}_s${k}`), { c0: 0, c1: 0, c2: 0, c3: 0 }); b.set(ctl, { q: 0, revealed: true, epoch: Date.now() }); await b.commit(); },
    async simulate() {},
    async login(email, pw) { await au.signInWithEmailAndPassword(auth, email, pw); return true; },
    async loginGoogle() { await au.signInWithPopup(auth, new au.GoogleAuthProvider()); return true; },
    onAuth(cb) { au.onAuthStateChanged(auth, cb); },
    async logout() { await au.signOut(auth); }
  };
}
