/* Target Time — modo demonstração.
   Substitui o cliente do Supabase por dados fictícios em memória.
   Nada aqui fala com o servidor: o app real roda igual, só que com dados de exemplo. */
(function () {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = a => a[Math.floor(rnd() * a.length)];
  const uid = (p, i) => p + '-' + String(i).padStart(4, '0') + '-demo';
  const now = Date.now(), H = 3600e3, D = 24 * H;
  const iso = t => new Date(t).toISOString();

  const ME = 'me-demo';
  const boxes = [
    { id: 'bx1', name: 'Assessoria Run+', kind: 'assessoria', city: 'Natal', partner: true },
    { id: 'bx2', name: 'Box Ponta Negra', kind: 'box', city: 'Natal', partner: false },
    { id: 'bx3', name: 'Corre Natal', kind: 'assessoria', city: 'Natal', partner: true },
    { id: 'bx4', name: 'Parnamirim Runners', kind: 'assessoria', city: 'Parnamirim', partner: false },
    { id: 'bx5', name: 'Academia Atlântico', kind: 'academia', city: 'Natal', partner: false }
  ].map(b => ({ ...b, created_at: iso(now - 90 * D) }));

  const names = ['Ana Clara Souza', 'Bruno Medeiros', 'Camila Freire', 'Diego Bezerra', 'Eduarda Lins', 'Felipe Araújo', 'Gabriela Nóbrega',
    'Henrique Dantas', 'Isabela Maia', 'João Pedro Galvão', 'Karina Fontes', 'Leonardo Pires', 'Mariana Tavares', 'Nicolas Rocha', 'Olívia Cunha',
    'Pedro Henrique Lopes', 'Rafaela Moura', 'Samuel Teixeira', 'Tatiane Borges', 'Vinícius Câmara', 'Yasmin Queiroz', 'Arthur Melo', 'Beatriz Farias'];
  const fem = n => /a$|Yasmin|Isabela|Beatriz|Olívia|Karina/.test(n.split(' ')[0]);
  const profiles = [{ id: ME, name: 'Lucas Andrade', city: 'Natal', box_id: 'bx1', is_admin: false, sex: 'homem', sports: ['corrida'], goals: ['bater_recorde'], level: 'intermediario', hide_counts: false, share_map: true, avatar_url: 'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20120%20120%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%22%20stop-color%3D%22%23D4F542%22/%3E%3Cstop%20offset%3D%221%22%20stop-color%3D%22%237FA312%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect%20width%3D%22120%22%20height%3D%22120%22%20fill%3D%22url%28%23g%29%22/%3E%3Ctext%20x%3D%2260%22%20y%3D%2278%22%20text-anchor%3D%22middle%22%20font-family%3D%22Arial%20Black%2CArial%22%20font-style%3D%22italic%22%20font-weight%3D%22900%22%20font-size%3D%2252%22%20fill%3D%22%23000%22%3ELA%3C/text%3E%3C/svg%3E', terms_accepted_at: iso(now - 20 * D), created_at: iso(now - 20 * D) }];
  names.forEach((n, i) => profiles.push({ id: uid('u', i), name: n, city: i % 7 === 6 ? 'Parnamirim' : 'Natal', box_id: i % 7 === 6 ? 'bx4' : pick(['bx1', 'bx2', 'bx3', 'bx5', null]), is_admin: false, sex: fem(n) ? 'mulher' : 'homem', avatar_url: null, created_at: iso(now - (30 + i) * D) }));
  const P = id => profiles.find(p => p.id === id);

  const CATKM = { '5k': 5, '10k': 10, '21k': 21.0975 };
  const results = [];
  let rid = 0;
  const addRes = (user, cat, time_s, daysAgo, extra = {}) => {
    const km = CATKM[cat], src = extra.source || (rnd() < .7 ? 'gps' : 'chip'), full = Math.floor(km), per = time_s / km;
    const splits = Array.from({ length: full }, (_, i) => Math.round(per * (1.03 - i * .012 + (rnd() - .5) * .05)));
    const used = splits.reduce((a, b) => a + b, 0), last_m = Math.round((km - full) * 1000);
    const ev = src === 'gps' ? { hash: 'h' + (rid + 1), duration_s: time_s + Math.round(rnd() * 240), splits, last_m: last_m || null, last_s: last_m ? Math.max(1, time_s - used) : null, elev_m: Math.round(20 + rnd() * 90), distance_m: Math.round(km * 1000 + rnd() * 60), start: iso(now - daysAgo * D - 6 * H),
      checks: [{ name: 'Distância conferida pelo GPS', ok: true }, { name: 'Ritmo humano em todo o trajeto', ok: true }, { name: 'Sem pausas ou saltos no sinal', ok: true }, { name: 'Arquivo original do relógio', ok: true }] } : {};
    if (src === 'gps' && !last_m) splits[splits.length - 1] += time_s - used;
    const p = P(user);
    results.push({ id: 'r' + (++rid), user_id: user, category: cat, time_s, level: extra.level || (src === 'chip' ? 'oficial' : 'validado'), status: 'aprovado', source: src, event: src === 'chip' ? pick(['Corrida do Forte 2026', 'Meia de Natal 2026', 'Night Run Natal']) : null,
      box_id: p.box_id, distance_m: Math.round(km * 1000), evidence: ev, created_at: iso(now - daysAgo * D - rnd() * 10 * H), profiles: { name: p.name, city: p.city, avatar_url: p.avatar_url } });
  };
  profiles.slice(1).forEach((p, i) => {
    const base = (fem(p.name) ? 1560 : 1380) + i * 23 + rnd() * 140;
    addRes(p.id, '5k', Math.round(base), 1 + Math.floor(rnd() * 25));
    if (rnd() < .75) addRes(p.id, '10k', Math.round(base * 2.1 + rnd() * 80), 2 + Math.floor(rnd() * 25));
    if (rnd() < .4) addRes(p.id, '21k', Math.round(base * 4.65 + rnd() * 200), 3 + Math.floor(rnd() * 25));
  });
  addRes(ME, '5k', 1447, 0.2, { source: 'gps' });
  addRes(ME, '5k', 1502, 9, { source: 'gps' });
  addRes(ME, '10k', 3118, 4, { source: 'gps' });
  addRes(ME, '21k', 7020, 16, { source: 'chip' });
  results.sort((a, b) => b.created_at.localeCompare(a.created_at));

  const kudos = [];
  results.slice(0, 30).forEach(r => profiles.forEach(p => { if (p.id !== r.user_id && rnd() < .22) kudos.push({ user_id: p.id, result_id: r.id, created_at: r.created_at, profiles: { name: p.name, avatar_url: p.avatar_url }, results: { user_id: r.user_id } }); }));

  const path = (lat, lon, pts, dLat, dLon) => Array.from({ length: pts }, (_, i) => [+(lat + dLat * i + Math.sin(i / 3) * .0006).toFixed(6), +(lon + dLon * i + Math.cos(i / 4) * .0005).toFixed(6)]);
  const routes = [
    { id: 'rt1', name: 'Via Costeira 5K', description: 'Plano, à beira-mar, do Parque das Dunas a Ponta Negra.', city: 'Natal', distance_m: 5000, elevation_m: 38, ref_points: path(-5.835, -35.186, 40, -.00085, -.00035) },
    { id: 'rt2', name: 'Ponte Newton Navarro', description: 'Ida e volta na ponte, com subida forte.', city: 'Natal', distance_m: 4200, elevation_m: 96, ref_points: path(-5.765, -35.205, 30, .0005, .0011) },
    { id: 'rt3', name: 'Parque da Cidade 10K', description: 'Trilha e asfalto, ideal para longão.', city: 'Natal', distance_m: 10000, elevation_m: 120, ref_points: path(-5.832, -35.231, 50, -.0004, .0007) }
  ].map(r => ({ ...r, active: true, created_by: null, created_at: iso(now - 60 * D) }));
  const route_results = [];
  routes.forEach(r => profiles.forEach((p, i) => { if (rnd() < .5 || p.id === ME) route_results.push({ route_id: r.id, user_id: p.id, time_s: Math.round(r.distance_m / 1000 * (270 + i * 4 + rnd() * 60)), created_at: iso(now - rnd() * 20 * D), name: p.name, box_id: p.box_id }); }));

  const ends = d => new Date(now + d * D).toISOString().slice(0, 10), starts = d => new Date(now - d * D).toISOString().slice(0, 10);
  const challenges = [
    { id: 'c1', title: 'Sub-25 no 5K', description: null, kind: 'beat', category: '5k', target: 1500, sponsor: null, starts_at: starts(10), ends_at: ends(20) },
    { id: 'c2', title: '50 km em dezembro', description: null, kind: 'km', category: null, target: 50, sponsor: 'Assessoria Run+', starts_at: starts(11), ends_at: ends(19) },
    { id: 'c3', title: 'Sub-50 no 10K', description: null, kind: 'beat', category: '10k', target: 3000, sponsor: null, starts_at: starts(5), ends_at: ends(40) }
  ].map(c => ({ ...c, active: true, created_at: iso(now - 12 * D) }));
  const challenge_members = [];
  challenges.forEach(c => profiles.forEach((p, i) => { if (rnd() < .45) challenge_members.push({ challenge_id: c.id, user_id: p.id, joined_at: iso(now - 5 * D), completed_at: rnd() < .3 ? iso(now - D) : null }); }));
  if (!challenge_members.some(m => m.challenge_id === 'c1' && m.user_id === ME)) challenge_members.push({ challenge_id: 'c1', user_id: ME, joined_at: iso(now - 5 * D), completed_at: iso(now - 3 * H) });
  if (!challenge_members.some(m => m.challenge_id === 'c2' && m.user_id === ME)) challenge_members.push({ challenge_id: 'c2', user_id: ME, joined_at: iso(now - 5 * D), completed_at: null });

  const notifications = [
    { id: 'n1', user_id: ME, body: 'Corrida validada pelo GPS: Corrida 5K em 24:07. Você está em #3 em Natal.', kind: 'result', read: false, created_at: iso(now - 4 * H) },
    { id: 'n2', user_id: ME, body: 'Camila Freire deu parabéns pela sua corrida.', kind: 'kudos', read: false, created_at: iso(now - 3 * H) },
    { id: 'n3', user_id: ME, body: 'Desafio concluído: Sub-25 no 5K.', kind: 'challenge', read: true, created_at: iso(now - 3 * H) },
    { id: 'n4', user_id: ME, body: 'Bruno Medeiros passou o seu tempo no 10K. Faltam 0:17 para retomar a posição.', kind: 'rank', read: true, created_at: iso(now - 2 * D) }
  ];

  const best = (rows, key) => { const m = new Map(); rows.forEach(r => { const k = key(r); if (!m.has(k) || m.get(k).time_s > r.time_s) m.set(k, r); }); return [...m.values()]; };
  const bx = id => boxes.find(b => b.id === id);
  const views = {
    leaderboard: () => best(results.filter(r => r.status === 'aprovado' && r.level !== 'pessoal'), r => r.user_id + r.category).map(r => { const p = P(r.user_id); return { age_group: ['sub30','30a39','40a49','50mais'][(parseInt(r.user_id.replace(/\D/g, '') || '1', 10)) % 4], result_id: r.id, user_id: r.user_id, category: r.category, time_s: r.time_s, level: r.level, source: r.source, event: r.event, created_at: r.created_at, name: p.name, city: p.city, box_id: p.box_id, box_name: bx(p.box_id)?.name || null, sex: p.sex, avatar_url: p.avatar_url }; }),
    route_leaderboard: () => best(route_results, r => r.route_id + r.user_id),
    league_month: () => boxes.map(b => { const ids = profiles.filter(p => p.box_id === b.id).map(p => p.id); return { box_id: b.id, name: b.name, city: b.city, partner: b.partner, points: results.filter(r => ids.includes(r.user_id)).length * 10 + route_results.filter(r => ids.includes(r.user_id)).length * 5, athletes: ids.length }; })
  };
  const pf = id => { const p = P(id); return { name: p.name, city: p.city, avatar_url: p.avatar_url, hide_counts: false }; };
  const art = (c1, c2) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="800" height="800" fill="url(#g)"/><path d="M0 620 Q200 520 400 600 T800 560 V800 H0Z" fill="rgba(0,0,0,.35)"/><circle cx="620" cy="180" r="70" fill="rgba(255,255,255,.55)"/></svg>`);
  // Largada ao amanhecer, desenhada: nenhuma foto de pessoa no demo.
  const dawn = 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1B1F4B"/><stop offset=".45" stop-color="#8E3B6E"/><stop offset=".72" stop-color="#F0803C"/><stop offset="1" stop-color="#FFD27A"/></linearGradient><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6A55A"/><stop offset="1" stop-color="#3A2A5C"/></linearGradient><radialGradient id="u" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#FFF6D6"/><stop offset=".35" stop-color="#FFE08A" stop-opacity=".9"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient><linearGradient id="r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3B3148"/><stop offset="1" stop-color="#14121C"/></linearGradient><pattern id="c" width="28" height="28" patternUnits="userSpaceOnUse"><rect width="28" height="28" fill="#F6F4EE"/><rect width="14" height="14" fill="#0B0D10"/><rect x="14" y="14" width="14" height="14" fill="#0B0D10"/></pattern></defs><rect width="800" height="800" fill="url(#s)"/><circle cx="520" cy="452" r="230" fill="url(#u)"/><circle cx="520" cy="452" r="58" fill="#FFF3C4"/><rect y="452" width="800" height="120" fill="url(#w)"/><rect x="486" y="462" width="68" height="5" rx="2" fill="#FFF3C4" opacity=".8"/><rect x="470" y="484" width="100" height="6" rx="3" fill="#FFF3C4" opacity=".55"/><rect x="448" y="512" width="144" height="7" rx="3" fill="#FFF3C4" opacity=".35"/><path d="M0 470C70 400 150 330 215 318c52-10 92 38 150 92 40 36 70 50 100 60H0z" fill="#2A2140"/><path d="M0 800V560c200-22 600-22 800 0v240z" fill="#1B1726"/><path d="M330 560h140l210 240H120z" fill="url(#r)"/><path d="M398 566h4l6 234h-16z" fill="#F6F4EE" opacity=".5"/><rect x="262" y="330" width="16" height="250" rx="4" fill="#0B0D10"/><rect x="522" y="330" width="16" height="250" rx="4" fill="#0B0D10"/><rect x="250" y="318" width="300" height="56" rx="8" fill="url(#c)"/><rect x="250" y="374" width="300" height="12" fill="#D4F542"/></svg>`);
  const posts = [
    { id: 'p1', user_id: uid('u', 1), photo_url: dawn, caption: 'Largada da Meia de Natal. Que prova!', created_at: iso(now - 2 * H) },
    { id: 'p2', user_id: uid('u', 2), photo_url: art('#F7A548', '#7A2E8E'), caption: 'Nascer do sol na Via Costeira, 10 km antes do trabalho.', created_at: iso(now - 26 * H) },
    { id: 'p3', user_id: ME, photo_url: art('#2B6CB0', '#0B132B'), caption: 'Treino de tiro na chuva. Sub-24 está chegando.', created_at: iso(now - 50 * H) }
  ].map(x => ({ ...x, profiles: pf(x.user_id) }));
  const post_likes = []; posts.forEach(x => profiles.forEach(p => { if (p.id !== x.user_id && rnd() < .5) post_likes.push({ post_id: x.id, user_id: p.id }); }));
  const says = ['Voou!', 'Que ritmo, parabéns!', 'Semana que vem eu busco esse tempo.', 'Bora treinar junto?', 'Monstro demais.'];
  const comments = []; let cid = 0;
  const addC = (key, id) => { const n = 1 + Math.floor(rnd() * 3); for (let i = 0; i < n; i++) { const u = pick(profiles.slice(1)); comments.push({ id: 'c' + (++cid), user_id: u.id, [key]: id, body: pick(says), created_at: iso(now - rnd() * 40 * H), profiles: { name: u.name, avatar_url: u.avatar_url } }); } };
  posts.forEach(x => addC('post_id', x.id)); results.slice(0, 8).forEach(r => { if (rnd() < .6) addC('result_id', r.id); });
  const number_history = [[ '5k', 27, 120], ['5k', 9, 80], ['5k', 3, 40], ['5k', 1, 0.2], ['10k', 12, 60], ['10k', 1, 4], ['21k', 1, 16]].map(([category, pos, d], i) => ({ id: i, user_id: ME, category, city: 'Natal', pos, time_s: 0, created_at: iso(now - d * D) }));
  results.forEach(r => r.profiles.hide_counts = false);
  const M = 60000, pn = i => { const u = profiles[i % profiles.length]; return { user_id: u.id, profiles: { name: u.name, avatar_url: u.avatar_url } }; };
  let mid = 0; const rm = (room, i, min, body) => ({ id: ++mid, room, ...pn(i), body, created_at: iso(now - min * M) });
  const room_messages = [
    rm('geral', 3, 300, 'Bom dia, galera! Alguém vai na Meia de Natal?'), rm('geral', 5, 290, 'Eu vou! Primeira meia da vida.'), rm('geral', 7, 44, 'Dica: hidratação a cada 5 km nesse calor.'),
    rm('5k', 2, 200, 'Quem treina na Via Costeira de manhã?'), rm('5k', 4, 190, 'Eu, terça e quinta às 5h30.'), rm('5k', 6, 185, 'Posso colar? Estou tentando baixar de 27 min.'), rm('5k', 4, 180, 'Claro! A gente faz tiro de 400 m na quinta.'), rm('5k', 9, 22, 'Fiz 24:50 hoje. Sub-25 saiu!'), rm('5k', 2, 20, 'Monstro! Parabéns.'),
    rm('10k', 8, 500, 'Qual pace vocês seguram nos 10?'), rm('10k', 10, 480, 'Entre 5:10 e 5:20. Ainda sofrendo no km 8.'),
    rm('15k', 11, 900, 'Longão de 15 no domingo, saída do Parque das Dunas.'),
    rm('21k', 12, 1400, 'Planilha de 12 semanas para a meia: alguém tem uma boa?'), rm('21k', 13, 1300, 'Tenho a que usei ano passado. Te mando por mensagem.')];
  const dm_messages = [[uid('u', 4), 'in', 190, 'E aí, Lucas! Bora treinar quinta?'], [uid('u', 4), 'out', 185, 'Bora! Que horas?'], [uid('u', 4), 'in', 180, '5h30 na Via Costeira. Tiro de 400 m.'],
    [uid('u', 2), 'in', 30, 'Parabéns pelo 001 no 5K! Semana que vem eu busco.'], [uid('u', 9), 'out', 2000, 'Valeu pela dica do tênis!']]
    .map(([peer, dir, min, body]) => ({ id: ++mid, sender: dir === 'in' ? peer : ME, recipient: dir === 'in' ? ME : peer, body, created_at: iso(now - min * M), read_at: peer === uid('u', 2) ? null : iso(now) }));
  const sat = new Date(now + D); while (sat.getDay() !== 6) sat.setDate(sat.getDate() + 1); sat.setHours(5, 30, 0, 0); const sun = new Date(sat.getTime() + 4 * D); sun.setHours(6, 0, 0, 0);
  const meetups = [{ id: 'm1', title: 'Longão de sábado', starts_at: sat.toISOString(), place: 'Em frente ao Parque das Dunas', note: 'Ritmo leve, todos os níveis. Tem água no km 5.', route_id: 'rt1', routes: { name: 'Via Costeira 5K', distance_m: 5000 } },
    { id: 'm2', title: 'Subida da ponte', starts_at: sun.toISOString(), place: 'Pé da ponte, lado da Redinha', note: null, route_id: 'rt2', routes: { name: 'Ponte Newton Navarro', distance_m: 4200 } }];
  const meetup_presence = []; meetups.forEach((m, k) => profiles.slice(1, k ? 5 : 13).forEach(u => meetup_presence.push({ meetup_id: m.id, user_id: u.id, profiles: { name: u.name, avatar_url: u.avatar_url } })));
  const prize_rankings = [{ id: 'pz1', title: 'Rei do 5K de Natal', category: '5k', city: 'Natal', prize: 'Um par de tênis de corrida para o 1º lugar', starts_at: iso(now - 12 * D), ends_at: iso(now + 18 * D) }];
  const follows = [2, 4, 6, 9].map(i => ({ follower: ME, followed: uid('u', i) })).concat([1, 2, 3, 5, 7, 8, 10].map(i => ({ follower: uid('u', i), followed: ME })));
  const tables = { follows, prize_rankings, room_messages, dm_messages, meetups, meetup_presence, blocks: [], profiles, boxes, results, kudos, routes, route_results, challenges, challenge_members, notifications, posts, post_likes, comments, number_history, reports: [{ id: 1, created_at: iso(now - 3 * H), post_id: 'p2', comment_id: null, posts: posts[1], comments: null }, { id: 2, created_at: iso(now - 5 * H), post_id: null, comment_id: comments[0].id, posts: null, comments: comments[0] }], box_coaches: [], coach_requests: [], push_subscriptions: [] };

  const get = (row, path) => path.split('.').reduce((o, k) => o == null ? o : o[k], row);
  const toast = msg => { try { const t = document.getElementById('toast'); t.textContent = msg; t.classList.remove('bad'); t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 2600); } catch (e) {} };
  const DEMO_MSG = 'Na demonstração isso não é salvo. Crie sua conta no app.';

  function query(name) {
    const st = { name, filters: [], order: null, limit: null, single: false, maybe: false, head: false, count: false, op: 'select', payload: null };
    const q = {
      select(cols, o) { if (st.op === 'select') { st.head = !!o?.head; st.count = !!o?.count; } return q; },
      insert(v) { st.op = 'insert'; st.payload = v; return q; }, update(v) { st.op = 'update'; st.payload = v; return q; }, delete() { st.op = 'delete'; return q; }, upsert(v) { st.op = 'insert'; st.payload = v; return q; },
      eq(c, v) { st.filters.push(r => get(r, c) === v); return q; }, neq(c, v) { st.filters.push(r => get(r, c) !== v); return q; },
      lt(c, v) { st.filters.push(r => get(r, c) < v); return q; }, lte(c, v) { st.filters.push(r => get(r, c) <= v); return q; },
      gt(c, v) { st.filters.push(r => get(r, c) > v); return q; }, gte(c, v) { st.filters.push(r => get(r, c) >= v); return q; },
      in(c, v) { st.filters.push(r => v.includes(get(r, c))); return q; },
      ilike(c, v) { const re = new RegExp('^' + v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*') + '$', 'i'); st.filters.push(r => re.test(get(r, c) || '')); return q; },
      not(c, op, v) { st.filters.push(r => op === 'is' ? get(r, c) !== v : get(r, c) !== v); return q; },
      is(c, v) { st.filters.push(r => get(r, c) === v); return q; },
      order(c, o) { st.order = [c, o?.ascending !== false]; return q; }, limit(n) { st.limit = n; return q; }, range(a, b) { st.limit = b + 1; return q; },
      single() { st.single = true; return q; }, maybeSingle() { st.maybe = true; return q; },
      then(res, rej) { return Promise.resolve(run()).then(res, rej); }
    };
    function run() {
      if (st.op !== 'select') { const T = tables[name];
        if (st.op === 'insert' && name === 'room_messages') { T.push({ id: Date.now(), created_at: new Date().toISOString(), ...st.payload, profiles: { name: P(ME).name, avatar_url: P(ME).avatar_url } }); return { data: null, error: null }; }
        if (st.op === 'insert' && name === 'dm_messages') { T.push({ id: Date.now(), created_at: new Date().toISOString(), read_at: null, ...st.payload }); return { data: null, error: null }; }
        if (st.op === 'insert' && name === 'meetup_presence') { T.push({ ...st.payload, profiles: { name: P(ME).name, avatar_url: P(ME).avatar_url } }); return { data: null, error: null }; }
        if (name === 'follows') { if (st.op === 'insert') T.push({ ...st.payload }); else for (let i = T.length - 1; i >= 0; i--) if (st.filters.every(f => f(T[i]))) T.splice(i, 1); return { data: null, error: null }; }
        if (st.op === 'insert' && name === 'blocks') { T.push({ ...st.payload }); return { data: null, error: null }; }
        if (st.op === 'delete' && ['room_messages','dm_messages','meetup_presence'].includes(name)) { for (let i = T.length - 1; i >= 0; i--) if (st.filters.every(f => f(T[i]))) T.splice(i, 1); return { data: null, error: null }; }
        if (name === 'post_likes' || name === 'kudos') { if (st.op === 'insert') T.push({ ...st.payload }); else if (st.op === 'delete') { for (let i = T.length - 1; i >= 0; i--) if (st.filters.every(f => f(T[i]))) T.splice(i, 1); } return { data: null, error: null }; }
        if (name === 'comments' && st.op === 'insert') { T.push({ id: 'cx' + Date.now(), created_at: new Date().toISOString(), ...st.payload, profiles: { name: P(ME).name, avatar_url: P(ME).avatar_url } }); return { data: null, error: null }; }
        if (name === 'profiles' && st.op === 'update') { Object.assign(P(ME), st.payload); return { data: null, error: null }; }
        if (st.op === 'delete' && ['posts','comments','reports'].includes(name)) { for (let i = T.length - 1; i >= 0; i--) if (st.filters.every(f => f(T[i]))) { const x = T.splice(i, 1)[0]; if (name !== 'reports') { const R = tables.reports; for (let j = R.length - 1; j >= 0; j--) if (R[j].post_id === x.id || R[j].comment_id === x.id) R.splice(j, 1); } } return { data: null, error: null }; }
        if (name !== 'notifications' && name !== 'challenge_members' && name !== 'reports') toast(DEMO_MSG); return { data: st.single ? st.payload : null, error: null }; }
      let rows = (views[name] ? views[name]() : tables[name] || []).filter(r => st.filters.every(f => f(r)));
      if (st.order) { const [c, asc] = st.order; rows = rows.slice().sort((a, b) => (get(a, c) > get(b, c) ? 1 : get(a, c) < get(b, c) ? -1 : 0) * (asc ? 1 : -1)); }
      const count = rows.length;
      if (st.limit != null) rows = rows.slice(0, st.limit);
      if (st.head) return { data: null, count, error: null };
      if (st.single || st.maybe) return { data: rows[0] || null, count, error: null };
      return { data: rows.map(r => ({ ...r })), count, error: null };
    }
    return q;
  }

  const user = { id: ME, email: 'demo@targettime.app', user_metadata: { name: 'Lucas Andrade' } };
  const rpc = async (fn, args) => {
    if (fn === 'challenge_progress') { const c = challenges.find(x => x.id === args?.cid); if (!c) return { data: 0 }; if (c.kind === 'km') return { data: 31.4 }; const b = views.leaderboard().find(r => r.user_id === ME && r.category === c.category); return { data: b ? b.time_s : 0 }; }
    if (fn === 'log_my_numbers') return { data: null, error: null };
    if (fn === 'ref_click' || fn === 'claim_ref') return { data: false, error: null };
    if (fn === 'prize_standings') { const best = {}; results.filter(r => r.category === '5k' && r.status === 'aprovado').forEach(r => { if (!best[r.user_id] || r.time_s < best[r.user_id].time_s) best[r.user_id] = r; });
      return { data: Object.values(best).filter(r => r.user_id !== ME || window.__demoPro).sort((a, b) => a.time_s - b.time_s).slice(0, 12).map(r => ({ user_id: r.user_id, name: P(r.user_id).name, avatar_url: P(r.user_id).avatar_url, time_s: r.time_s })), error: null }; }
    if (fn === 'my_duels' && !window.__demoPro) return { data: [{ id: 'd1', category: '5k', status: 'pendente', mine: false, over: false, peer: uid('u', 2), peer_name: P(uid('u', 2)).name, peer_avatar: null, created_at: iso(now - 2 * H) }], error: null };
    if (fn === 'my_duels') return { data: [{ id: 'd1', category: '5k', status: 'pendente', mine: false, over: false, peer: uid('u', 2), peer_name: P(uid('u', 2)).name, peer_avatar: null, created_at: iso(now - 2 * H) },
      { id: 'd2', category: '10k', status: 'aceito', mine: true, over: false, ends_at: iso(now + 9 * D), peer: uid('u', 4), peer_name: P(uid('u', 4)).name, peer_avatar: null, my_time: 3118, peer_time: 3190, created_at: iso(now - 5 * D) },
      { id: 'd3', category: '5k', status: 'aceito', mine: true, over: true, ends_at: iso(now - 3 * D), peer: uid('u', 6), peer_name: P(uid('u', 6)).name, peer_avatar: null, my_time: 1447, peer_time: 1502, created_at: iso(now - 20 * D) }], error: null };
    if (fn === 'create_duel' || fn === 'answer_duel') return { data: 'ok', error: null };
    if (fn === 'cancel_duel') return { data: null, error: null };
    if (fn === 'pro_ids') return { data: (args.p_ids || []).filter(i => (i === ME && window.__demoPro) || (i !== ME && parseInt(i.replace(/\D/g, '') || '0', 10) % 3 !== 0)), error: null };
    if (fn === 'settle_my_duels') return { data: 0, error: null };
    if (fn === 'my_birth_year') return { data: 1994, error: null };
    if (fn === 'set_birth_year') return { data: null, error: null };
    if (fn === 'my_plan') return { data: { pro: !!window.__demoPro, status: window.__demoPro ? 'active' : null, source: 'site', until: window.__demoPro ? iso(now + 30 * D) : null, interest: false }, error: null };
    if (fn === 'want_pro') { window.__demoPro = true; return { data: true, error: null }; }
    if (fn === 'admin_subscribers') return { data: { active: 41, paying: 34, interest: 58, revenue30_cents: 44166, list: profiles.slice(1, 7).map((u, i) => ({ name: u.name, email: u.name.split(' ')[0].toLowerCase() + '@email.com', status: 'active', source: ['site', 'apple', 'google', 'cortesia'][i % 4], until: iso(now + (5 + i * 4) * D) })) }, error: null };
    if (fn === 'admin_invites') return { data: [{ token: '3f2a9c1e-7b4d-4e2a-9c1e-5d6f7a8b9c0d', name: 'Ana Corredora', pct: 20, expires_at: iso(now + 12 * D) }], error: null };
    if (fn === 'invite_info') return { data: { valid: true, name: 'Lucas Andrade', pct: 20 }, error: null };
    if (fn === 'affiliate_stats') return { data: [{ id: 'af1', code: 'lucascorre', name: 'Lucas Andrade', active: true, pct: 20, paying: 12, earned_cents: 9353, pending_cents: 3118, clicks: 214, signups: 37, last30: 21, actives: 19, mine: true, linked: true, created_at: iso(now - 40 * D),
      recent: profiles.slice(3, 11).map((u, i) => ({ name: u.name.split(' ')[0], city: u.city, at: iso(now - (i * 2 + 1) * D), active: i % 3 !== 1 })) }], error: null };
    if (fn === 'dm_unread') return { data: dm_messages.filter(m => m.recipient === ME && !m.read_at).length, error: null };
    if (fn === 'dm_thread') { dm_messages.forEach(m => { if (m.sender === args.peer && m.recipient === ME) m.read_at = m.read_at || iso(Date.now()); }); return { data: dm_messages.filter(m => (m.sender === args.peer && m.recipient === ME) || (m.sender === ME && m.recipient === args.peer)).sort((a, b) => a.created_at < b.created_at ? -1 : 1).map(m => ({ id: m.id, sender: m.sender, body: m.body, created_at: m.created_at })), error: null }; }
    if (fn === 'my_conversations') { const by = {}; dm_messages.slice().sort((a, b) => a.created_at < b.created_at ? -1 : 1).forEach(m => { const peer = m.sender === ME ? m.recipient : m.sender; by[peer] = m; });
      return { data: Object.entries(by).filter(([peer]) => !tables.blocks.some(b => b.blocked === peer)).map(([peer, m]) => ({ peer, name: P(peer).name, avatar_url: P(peer).avatar_url, body: m.body, mine: m.sender === ME, created_at: m.created_at, unread: dm_messages.filter(x => x.sender === peer && x.recipient === ME && !x.read_at).length })).sort((a, b) => a.created_at < b.created_at ? 1 : -1), error: null }; }
    if (fn === 'get_track') { const r = results.find(x => x.id === args?.rid); if (!r || r.source !== 'gps') return { data: null, error: null }; const mine = r.user_id === ME, all = path(-5.835, -35.186, 44, -.00085, -.00035); return { data: { pts: mine ? all : all.slice(3, -3), mine }, error: null }; }
    if (fn === 'save_track') return { data: true, error: null };
    if (fn === 'admin_stats') { const mo = results.filter(r => new Date(r.created_at).getMonth() === new Date().getMonth());
      return { data: { athletes: profiles.length, new_7d: 4, new_30d: 11, results_month: mo.length, results_total: results.length, active_month: new Set(mo.map(r => r.user_id)).size, pending: 0, teams: boxes.length, routes: routes.length, challenges: challenges.length, members: challenge_members.length, push: 9,
        cities: [{ city: 'Natal', n: profiles.filter(p => p.city === 'Natal').length }, { city: 'Parnamirim', n: profiles.filter(p => p.city === 'Parnamirim').length }],
        weekly: [3, 5, 2, 6, 4, 8, 7, 4].map((n, i) => ({ w: new Date(now - (7 - i) * 7 * D).toISOString().slice(0, 10), n })),
        challenge_list: challenges.map(c => ({ id: c.id, title: c.title, sponsor: c.sponsor, ends_at: c.ends_at, members: challenge_members.filter(m => m.challenge_id === c.id).length, done: challenge_members.filter(m => m.challenge_id === c.id && m.completed_at).length })) } }; }
    toast(DEMO_MSG); return { data: null, error: null };
  };
  window.supabase = { createClient: () => ({
    from: query, rpc, channel: () => { const c = { on: () => c, subscribe: () => c }; return c; }, removeChannel: () => {},
    auth: { getUser: async () => ({ data: { user } }), getSession: async () => ({ data: { session: { user } } }), onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
      signOut: async () => { location.href = '/app/'; return {}; }, signInWithPassword: async () => ({ data: { user }, error: null }), signUp: async () => ({ data: { user }, error: null }),
      resetPasswordForEmail: async () => ({ error: null }), updateUser: async () => { toast(DEMO_MSG); return { error: null }; } },
    storage: { from: () => ({ upload: async () => { toast(DEMO_MSG); return { error: { message: 'demo' } }; }, remove: async () => ({}), getPublicUrl: () => ({ data: { publicUrl: '' } }) }) },
    functions: { invoke: async () => ({ data: null, error: { message: 'Na demonstração o envio de corridas está desativado. Crie sua conta para enviar o seu GPX.' } }) }
  }) };
  try { localStorage.setItem('tt-fr-' + ME, '1'); } catch (e) {}
})();
