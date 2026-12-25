import { useEffect, useState } from 'react';
import type { LogLine } from './game/types';
import { HEROES, HERO_SKILL_INFO, type HeroDef } from './game/heroes';
import { GameSession, type BuffDef, type ItemDef } from './game/session';
import { saveSessionToVK, loadSessionFromVK, clearSessionInVK } from './game/vkStorage';
import { upsertLeaderboard, getLeaderboard, type LeaderboardEntry } from './game/leaderboard';

type VkUser = { vkId: number; firstName?: string; lastName?: string; photoUrl?: string };

// Получаем пользователя VK. Вне VK возвращаем null.
async function getVkUser(): Promise<VkUser | null> {
  try {
    const bridge = (await import('@vkontakte/vk-bridge')).default;
    const initResult = await Promise.race([
      bridge.send('VKWebAppInit'),
      new Promise(resolve => setTimeout(() => resolve(null), 500)),
    ]);
    if (!initResult) return null;
    const user = await bridge.send('VKWebAppGetUserInfo');
    return {
      vkId: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      photoUrl: user.photo_200,
    };
  } catch {
    return null;
  }
}

export default function App() {
  const [session, setSession] = useState<GameSession | null>(null);
  const [saved, setSaved] = useState<GameSession | null>(null);
  const [vkUser, setVkUser] = useState<VkUser | null>(null);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [tick, setTick] = useState(0);
  const rerender = () => setTick(t => t + 1);

  useEffect(() => {
    (async () => {
      const raw = await loadSessionFromVK();
      if (raw) {
        try {
          const s = GameSession.fromJSON(raw);
          if (s.phase !== 'select') setSaved(s);
        } catch { /* битое сохранение — игнорируем */ }
      }
      // VK user грузим отдельно и не блокируем сохранение
      getVkUser().then(setVkUser).catch(() => {});
    })();
  }, []);

  const persist = async (s: GameSession) => {
    try { await saveSessionToVK(s.toJSON()); } catch { /* ignore */ }
  };

  const postLeaderboardIfFinished = async (s: GameSession) => {
    if (!vkUser) return;
    if (s.phase === 'won' || s.winRate >= 9) {
      try {
        await upsertLeaderboard({
          vkId: vkUser.vkId,
          firstName: vkUser.firstName,
          lastName: vkUser.lastName,
          photoUrl: vkUser.photoUrl,
          wins: s.winRate,
        });
      } catch { /* ignore */ }
    }
  };

  const startGame = (heroId: HeroDef['id']) => {
    const s = new GameSession(heroId);
    setSession(s);
    setSaved(null);
    s.startFight();
    persist(s);
    rerender();
  };

  const continueGame = () => {
    if (!saved) return;
    setSession(saved);
    setSaved(null);
    rerender();
  };

  const reset = async () => {
    setSession(null);
    setSaved(null);
    clearSessionInVK().catch(() => {});
    rerender();
  };

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-mark">БР</div>
        <div>
          <div className="eyebrow">BROWSER RPG · PROTOTYPE</div>
          <h1>Бургерный рогалик</h1>
        </div>
        <div className="top-meta">
          {session && <span>Победы: {session.winRate}/9</span>}
          <button
            className="secondary-btn"
            style={{ padding: '6px 10px', fontSize: 11 }}
            onClick={() => setShowLeaderboard(true)}
          >
            🏆 Рейтинг
          </button>
        </div>
      </header>

      {!session && !saved && <SelectScreen onStart={startGame} />}

      {!session && saved && (
        <ContinueScreen session={saved} onContinue={continueGame} onReset={reset} />
      )}

      {session && session.phase === 'battle' && session.boss && (
        <BattleScreen session={session} rerender={rerender} persist={persist} />
      )}

      {session && session.phase === 'shops' && (
        <ShopScreen session={session} rerender={rerender} persist={persist} />
      )}

      {session && (session.phase === 'won' || session.phase === 'lost') && (
        <ResultScreen session={session} onReset={reset} onVictory={postLeaderboardIfFinished} />
      )}

      {showLeaderboard && <LeaderboardModal onClose={() => setShowLeaderboard(false)} />}

      <footer>
        <span>Прототип 0.4 · VK Storage + Supabase</span>
        <span>Логика и баланс — из исходного RPGbot.py</span>
      </footer>
    </main>
  );
}

// ---------- Экран продолжения ----------
function ContinueScreen({ session, onContinue, onReset }: {
  session: GameSession; onContinue: () => void; onReset: () => void;
}) {
  return (
    <section className="screen result-screen">
      <div className="result-icon">💾</div>
      <div className="eyebrow">НАЙДЕНО СОХРАНЕНИЕ</div>
      <h2>Продолжить прохождение?</h2>
      <p>Герой: {session.player.name}. Победы: {session.winRate}/9.</p>
      <div className="actions" style={{ justifyContent: 'center' }}>
        <button className="primary-btn" onClick={onContinue}>Продолжить →</button>
        <button className="secondary-btn" onClick={onReset}>Начать заново</button>
      </div>
    </section>
  );
}

// ---------- Выбор героя ----------
function SelectScreen({ onStart }: { onStart: (id: HeroDef['id']) => void }) {
  const [picked, setPicked] = useState<HeroDef | null>(null);
  return (
    <section className="screen">
      <div className="intro">
        <div className="eyebrow">НОВОЕ ПРОХОЖДЕНИЕ</div>
        <h2>Выбери персонажа</h2>
        <p>Пять героев из оригинальной версии. Стартовые характеристики и способности перенесены из Python-проекта.</p>
      </div>
      <div className="hero-grid">
        {HEROES.map(h => (
          <button key={h.id} className={`hero-card ${picked?.id === h.id ? 'selected' : ''}`} onClick={() => setPicked(h)}>
            <div className="hero-icon">{h.icon}</div>
            <div className="hero-name">{h.name}</div>
            <div className="hero-desc">{h.description}</div>
            <div className="mini-stats">
              <span>♥ {h.health}</span><span>⚔ {h.damage}</span><span>✦ {h.criticalChance}%</span>
            </div>
            <div className="card-skill">{h.skillName}</div>
          </button>
        ))}
      </div>
      {picked && (
        <div className="selected-panel">
          <div className="selected-avatar">{picked.icon}</div>
          <div className="selected-info">
            <div className="eyebrow">ВЫБРАННЫЙ ГЕРОЙ</div>
            <h3>{picked.name}</h3>
            <p>{HERO_SKILL_INFO[picked.id]}</p>
            <div className="stat-row">
              <div><small>Здоровье</small><b>{picked.health} HP</b></div>
              <div><small>Урон</small><b>{picked.damage}</b></div>
              <div><small>Крит</small><b>{picked.criticalChance}%</b></div>
              <div><small>Уклонение</small><b>{picked.missChance}%</b></div>
              <div><small>Вампиризм</small><b>{picked.lifesteal}%</b></div>
            </div>
          </div>
          <button className="primary-btn" onClick={() => onStart(picked.id)}>Начать приключение <span>→</span></button>
        </div>
      )}
    </section>
  );
}

// ---------- Бой ----------
function BattleScreen({ session, rerender, persist }: {
  session: GameSession; rerender: () => void;
  persist: (s: GameSession) => Promise<void>;
}) {
  const { player, boss } = session;
  if (!boss) return null;

  const doAttack = () => { session.playerAttack(); rerender(); persist(session); };
  const doSkill = () => { session.playerSkill(); rerender(); persist(session); };
  const doItem = () => { session.useItem(); rerender(); persist(session); };

  const skillDisabled = player.silence || player.stanTimer > 0 || player.cooldown > 0;

  return (
    <section className="screen battle-screen">
      <div className="battle-heading">
        <div>
          <div className="eyebrow">СРАЖЕНИЕ · БОЙ {session.winRate + 1}</div>
          <h2>Противник: {boss.name}</h2>
        </div>
      </div>
      <div className="arena">
        <FighterCard name={player.name} icon={player.icon} health={player.health}
          maxHealth={player.maxHealth} damage={player.damage} crit={player.criticalChance}
          cooldown={player.cooldown} isPlayer />
        <div className="versus">VS</div>
        <FighterCard name={boss.name} icon={boss.icon} health={boss.health}
          maxHealth={boss.maxHealth} damage={boss.damage} crit={boss.criticalChance}
          cooldown={0} isPlayer={false} />
      </div>
      <div className="boss-note"><span className="note-dot" /> {boss.description}</div>
      {session.location && (
        <div className="boss-note"><span className="note-dot" /> {session.location.icon} {session.location.name}: {session.location.description}</div>
      )}
      <div className="actions">
        <button className="primary-btn" onClick={doAttack}>⚔ Атаковать</button>
        <button className="secondary-btn" onClick={doSkill} disabled={skillDisabled}>
          ✦ {player.skillName} {player.cooldown > 0 ? `(${player.cooldown})` : ''}
        </button>
        <button className="secondary-btn" onClick={doItem} disabled={player.item === 'Пусто'}>
          🎒 {player.item === 'Пусто' ? 'Нет предмета' : player.item}
        </button>
      </div>
      <div className="combat-log">
        <div className="eyebrow">ХРОНИКА БОЯ</div>
        {session.log.map((l: LogLine) => (
          <div key={l.id} className={`log-line ${l.kind}`}>{l.text}</div>
        ))}
      </div>
    </section>
  );
}

// ---------- Магазины ----------
function ShopScreen({ session, rerender, persist }: {
  session: GameSession; rerender: () => void;
  persist: (s: GameSession) => Promise<void>;
}) {
  const choose = (kind: 'items' | 'stats') => { session.chooseShop(kind); rerender(); persist(session); };
  const pickBuff = (b: BuffDef) => { session.chooseBuff(b); rerender(); persist(session); };
  const pickItem = (i: ItemDef) => { session.chooseItem(i); rerender(); persist(session); };
  const next = () => { session.nextFight(); rerender(); persist(session); };

  return (
    <section className="screen result-screen">
      <div className="result-icon">✦</div>
      <div className="eyebrow">ПОБЕДА</div>
      <h2>Босс повержен</h2>
      <p>Выбери один из двух магазинов, как в оригинальной игре.</p>

      {!session.shopChoice && (
        <div className="shop-grid">
          <button className="shop-card" onClick={() => choose('items')}>
            <span>🧰</span><b>Лавка Серого Стаса</b><small>+50 урона · выбор 1 из 3 предметов</small>
          </button>
          <button className="shop-card" onClick={() => choose('stats')}>
            <span>⚒</span><b>Братишкино логово</b><small>+200 HP · выбор 1 из 3 баффов</small>
          </button>
        </div>
      )}

      {session.shopChoice === 'items' && (
        <div className="upgrade-panel">
          <h3>Лавка Серого Стаса</h3>
          <p>Выбери один предмет:</p>
          <div className="upgrade-actions">
            {session.itemOffers.map(i => (
              <button key={i.name} className="secondary-btn" onClick={() => pickItem(i)}>
                {i.name} — {i.description}
              </button>
            ))}
          </div>
          <button className="secondary-btn" onClick={next}>Пропустить и идти к боссу →</button>
        </div>
      )}

      {session.shopChoice === 'stats' && (
        <div className="upgrade-panel">
          <h3>Братишкино логово</h3>
          <p>Выбери один бафф:</p>
          <div className="upgrade-actions">
            {session.buffOffers.map(b => (
              <button key={b.name} className="secondary-btn" onClick={() => pickBuff(b)}>
                {b.name} — {b.description}
              </button>
            ))}
          </div>
          <button className="secondary-btn" onClick={next}>Пропустить и идти к боссу →</button>
        </div>
      )}
    </section>
  );
}

// ---------- Результат ----------
function ResultScreen({ session, onReset, onVictory }: {
  session: GameSession; onReset: () => void;
  onVictory: (s: GameSession) => Promise<void>;
}) {
  const won = session.phase === 'won';
  useEffect(() => { onVictory(session); }, []);
  return (
    <section className="screen result-screen">
      <div className="result-icon">{won ? '🏆' : '☠'}</div>
      <div className="eyebrow">{won ? 'ПРОХОЖДЕНИЕ ЗАВЕРШЕНО' : 'КОНЕЦ ИГРЫ'}</div>
      <h2>{won ? 'Король Макар повержен!' : 'Герой пал в бою'}</h2>
      <p>{won ? 'Ты прошёл девять побед и добрался до финала.' : 'Можно начать новое прохождение и попробовать другую тактику.'}</p>
      <button className="primary-btn" onClick={onReset}>Новое прохождение →</button>
    </section>
  );
}

// ---------- Модалка рейтинга ----------
function LeaderboardModal({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState<LeaderboardEntry[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    getLeaderboard().then(setRows).catch((e: any) => setErr(e?.message ?? String(e)));
  }, []);

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
      display: 'grid', placeItems: 'center', zIndex: 100, padding: 20,
    }} onClick={onClose}>
      <div className="upgrade-panel" style={{ maxWidth: 520, width: '100%', maxHeight: '80vh', overflow: 'auto' }}
        onClick={e => e.stopPropagation()}>
        <div className="eyebrow">ТАБЛИЦА ЛИДЕРОВ</div>
        <h3 style={{ marginTop: 6 }}>Топ-50 игроков</h3>
        {err && <p style={{ color: '#e5a0a0' }}>{err}</p>}
        {!rows && !err && <p>Загрузка…</p>}
        {rows && rows.length === 0 && <p>Пока никто не играл.</p>}
        {rows && rows.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, margin: '14px 0' }}>
            {rows.map((r, idx) => (
              <div key={r.vk_id} style={{
                display: 'flex', justifyContent: 'space-between',
                padding: '8px 10px', border: '1px solid #30394b', borderRadius: 8,
              }}>
                <span>#{idx + 1} {r.first_name ?? 'Игрок'} {r.last_name ?? ''}</span>
                <b>{r.wins} 🏆</b>
              </div>
            ))}
          </div>
        )}
        <button className="secondary-btn" onClick={onClose}>Закрыть</button>
      </div>
    </div>
  );
}

// ---------- Карточка бойца ----------
function FighterCard({ name, icon, health, maxHealth, damage, crit, cooldown, isPlayer }: {
  name: string; icon: string; health: number; maxHealth: number;
  damage: number; crit: number; cooldown: number; isPlayer: boolean;
}) {
  const percent = Math.max(0, Math.min(100, maxHealth > 0 ? (health / maxHealth) * 100 : 0));
  return (
    <div className={`fighter-card ${isPlayer ? 'player-card' : 'boss-card'}`}>
      <div className="fighter-icon">{icon}</div>
      <div className="fighter-name">{name}</div>
      <div className="hp-label"><span>Здоровье</span><b>{Math.max(0, health)}</b></div>
      <div className="hp-track"><div className="hp-fill" style={{ width: `${percent}%` }} /></div>
      <div className="fighter-stats">
        <span>Урон <b>{damage}</b></span><span>Крит <b>{crit}%</b></span>
      </div>
      {isPlayer && cooldown > 0 && <small className="status">Перезарядка: {cooldown}</small>}
    </div>
  );
}