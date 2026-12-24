#!/usr/bin/env python3
"""Monte Carlo balance check for the Starlight Chronicle simulation engine."""
import http.server, socketserver, threading, json, os
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), lambda *a, **k: Q(*a, directory=ROOT, **k))
srv.daemon_threads = True
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

JS = r"""
async () => {
  const sim = await import('./js/sim.js');
  const { COUNTRIES, BY_CODE } = await import('./js/data.js');
  function runSet(opts, N) {
    const out = { N, ages: [], causes: {}, countries: {}, girls: 0, choices: [], migrated: 0, married: 0, partnered: 0, kids: [], income40: [], assets: [], statsEnd: [], under5: 0, edu: {}, milestones: 0, optPicked: {} };
    for (let i = 0; i < N; i++) {
      const life = sim.createLife(Object.assign({ seed: 1000 + i * 7919 }, opts));
      let guard = 0;
      while (life.alive && guard++ < 130) {
        const res = sim.stepYear(life);
        if (res.died) break;
        if (res.offer) {
          const { option } = sim.autoPick(life, res.offer.offer, res.offer.options);
          out.optPicked[res.offer.offer.id + '.' + option.id] = (out.optPicked[res.offer.offer.id + '.' + option.id] || 0) + 1;
          sim.applyOption(life, res.offer.offer, option, true); sim.updateIncome(life);
        }
        if (res.milestone) { sim.setMilestoneNote(life, res.milestone.age, 'note'); out.milestones++; }
        if (life.age === 40) out.income40.push(life.income);
      }
      out.ages.push(life.deathAge);
      if (life.deathAge < 5) out.under5++;
      out.causes[life.cause] = (out.causes[life.cause] || 0) + 1;
      out.countries[life.baseCode] = (out.countries[life.baseCode] || 0) + 1;
      if (life.gender === 'F') out.girls++;
      out.choices.push(life.chosen.length);
      if (life.flags.migrated) out.migrated++;
      if (life.flags.married) out.married++;
      if (life.flags.partnered) out.partnered++;
      out.kids.push(life.flags.children);
      out.edu[life.flags.eduLevel || 'none'] = (out.edu[life.flags.eduLevel || 'none'] || 0) + 1;
      out.assets.push(life.assets);
      out.statsEnd.push([life.stats.health, life.stats.happy, life.stats.know, life.stats.rel]);
    }
    const avg = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
    const ages = out.ages.slice().sort((a, b) => a - b);
    const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => k + ':' + v);
    const asc = (a) => a.slice().sort((x, y) => x - y);
    return {
      N: out.N, meanAge: +avg(out.ages).toFixed(1), medianAge: ages[Math.floor(N / 2)], minAge: ages[0], maxAge: ages[ages.length - 1],
      p10: ages[Math.floor(N * 0.1)], p90: ages[Math.floor(N * 0.9)], under5pct: +(out.under5 / N * 100).toFixed(1),
      femalePct: +(out.girls / N * 100).toFixed(1), avgChoices: +avg(out.choices).toFixed(1), migratedPct: +(out.migrated / N * 100).toFixed(1),
      marriedPct: +(out.married / N * 100).toFixed(1), partneredPct: +(out.partnered / N * 100).toFixed(1),
      avgKids: +avg(out.kids).toFixed(2), income40median: asc(out.income40)[Math.floor(out.income40.length / 2)],
      assetsMedian: asc(out.assets)[Math.floor(N / 2)],
      statsEndAvg: [0, 1, 2, 3].map(j => +(avg(out.statsEnd.map(r => r[j]))).toFixed(1)),
      causesTop: top(out.causes, 8), countriesTop: top(out.countries, 6), edu: out.edu, milestonesAvg: +(out.milestones / N).toFixed(1),
      picks: top(out.optPicked, 14)
    };
  }
  return {
    presentBirth: runSet({ era: 'present', sampling: 'birth', pace: 60, originCode: 'KOR' }, 400),
    presentPop: runSet({ era: 'present', sampling: 'pop', pace: 60, originCode: 'KOR' }, 250),
    pastBirth: runSet({ era: 'past', sampling: 'birth', pace: 60, originCode: 'KOR' }, 150),
    futureBirth: runSet({ era: 'future', sampling: 'birth', pace: 60, originCode: 'KOR' }, 150),
  };
}
"""

with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_context().new_page()
    pg.goto(f'http://127.0.0.1:{port}/index.html', wait_until='load'); pg.wait_for_timeout(500)
    res = pg.evaluate(JS)
    if len(os.sys.argv) > 1 and os.sys.argv[1] == 'json':
        print(json.dumps(res, ensure_ascii=False, indent=1))
    else:
        for k, v in res.items():
            print('==', k)
            for kk, vv in v.items(): print('   ', kk, ':', vv)
    b.close()
