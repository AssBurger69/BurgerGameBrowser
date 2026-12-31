import { useEffect, useRef, useState } from 'react';
import type { LogLine } from './game/types';
import { HEROES, HERO_SKILL_INFO, type HeroDef } from './game/heroes';
import { GameSession, type BuffDef, type ItemDef } from './game/session';
import { saveSessionToVK, loadSessionFromVK, clearSessionInVK } from './game/vkStorage';
import { upsertLeaderboard, getLeaderboard, type LeaderboardEntry } from './game/leaderboard';
import { playMusic, stopMusic, playRandomMusic, resetRandomMusicHistory, pauseMusic, resumeMusic } from './game/music';
import {
  playClick,
  playAttack,
  playBossAttack,
  playRegen,
  playPoison,
  playBleed,
  playNotNow,
  playBratShop,
  playStasShop,
  playShopItem,
  playSkill,
  preloadSfx,
  unlockSfx,
} from './game/sfx';

type VkUser = { vkId: number; firstName?: string; lastName?: string; photoUrl?: string };

const BATTLE_TRACKS = [
  '/BurgerGameBrowser/audio/boss_fight_1.mp3',
  '/BurgerGameBrowser/audio/boss_fight_2.mp3',
  '/BurgerGameBrowser/audio/boss_fight_3.mp3',
  '/BurgerGameBrowser/audio/boss_fight_4.mp3',
  '/BurgerGameBrowser/audio/boss_fight_5.mp3',
  '/BurgerGameBrowser/audio/boss_fight_6.mp3',
  '/BurgerGameBrowser/audio/boss_fight_7.mp3',
  '/BurgerGameBrowser/audio/boss_fight_8.mp3',
  '/BurgerGameBrowser/audio/boss_fight_9.mp3',
  '/BurgerGameBrowser/audio/boss_fight_10.mp3',
  '/BurgerGameBrowser/audio/boss_fight_11.mp3',
];

async function getVkUser(): Promise<VkUser | null> {
  try {
    const bridge = (await import('@vkontakte/vk-bridge')).default;
    const init = await Promise.race([
      bridge.send('VKWebAppInit'),
      new Promise(resolve => setTimeout(() => resolve(null), 500)),
    ]);
    if (!init) return null;
    const user = await bridge.send('VKWebAppGetUserInfo');
    return { vkId: user.id, firstName: user.first_name, lastName: user.last_name, photoUrl: user.photo_200 };
  } catch { return null; }
}

export default function App() {
  const [session, setSession] = useState<GameSession | null>(null);
  const [saved, setSaved] = useState<GameSession | null>(null);
  const [vkUser, setVkUser] = useState<VkUser | null>(null);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [, setTick] = useState(0);
  const rerender = () => setTick(t => t + 1);

  useEffect(() => {
    preloadSfx();
    (async () => {
      const raw = await loadSessionFromVK();
      if (raw) {
        try {
          const s = GameSession.fromJSON(raw);
          if (s.phase !== 'menu' && s.phase !== 'lost' && s.phase !== 'won') setSaved(s);
        } catch { /* ignore */ }
      }
      getVkUser().then(setVkUser).catch(() => {});
    })();
  }, []);

  useEffect(() => {
    const unlock = () => {
      unlockSfx();
      window.removeEventListener('click', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('click', unlock);
    window.addEventListener('touchstart', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('click', unlock);
      window.removeEventListener('touchstart', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  useEffect(() => {
    if (!soundOn) {
      stopMusic();
      return;
    }
    if (!session) {
      playMusic('/BurgerGameBrowser/audio/main_menu.mp3');
      return;
    }
    if (session.phase === 'intro') {
      playMusic('/BurgerGameBrowser/audio/location_sound.mp3', false);
      return;
    }
    if (session.phase === 'battle' && session.boss) {
      if (session.boss.name === 'Король Макар') {
        playMusic('/BurgerGameBrowser/audio/makar_fight_song.mp3');
      } else {
        playRandomMusic(BATTLE_TRACKS);
      }
      return;
    }
    stopMusic();
  }, [session, session?.phase, session?.boss?.name, soundOn]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        pauseMusic();
      } else {
        resumeMusic();
      }
    };
    const onPageHide = () => pauseMusic();
    const onPageShow = () => resumeMusic();

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);

  const persist = async (s: GameSession) => {
    try { await saveSessionToVK(s.toJSON()); } catch { /* ignore */ }
  };

  const startNew = (heroId: HeroDef['id']) => {
    resetRandomMusicHistory();
    const s = new GameSession(heroId);
    setSession(s);
    setSaved(null);
    s.prepareFight();
    persist(s);
    rerender();
  };

  const continueGame = () => {
    if (!saved) return;
    setSession(saved);
    setSaved(null);
    rerender();
  };

  const backToMenu = () => {
    resetRandomMusicHistory();
    setSession(null);
    setSaved(null);
    clearSessionInVK().catch(() => {});
    rerender();
  };

  const onVictory = async (s: GameSession) => {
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

  return (
    <main className="shell">
      {!session && (
        <MenuScreen
          hasSave={!!saved}
          onContinue={continueGame}
          onNewGameStart={startNew}
          onLeaderboard={() => setShowLeaderboard(true)}
          soundOn={soundOn}
          onToggleSound={() => setSoundOn(v => !v)}
        />
      )}

      {session && session.phase === 'intro' && (
        <IntroScreen
          session={session}
          onContinue={() => { session.startFight(); rerender(); persist(session); }}
          onExit={backToMenu}
        />
      )}
      {session && session.phase === 'battle' && session.boss && (
        <BattleScreen session={session} rerender={rerender} persist={persist} onExit={backToMenu} />
      )}
      {session && session.phase === 'victory' && (
        <VictoryScreen session={session} rerender={rerender} persist={persist} onExit={backToMenu} />
      )}
      {session && session.phase === 'shop' && (
        <ShopScreen session={session} rerender={rerender} persist={persist} onExit={backToMenu} />
      )}
      {session && session.phase === 'shopResult' && (
        <ShopResultScreen session={session} rerender={rerender} persist={persist} onExit={backToMenu} />
      )}
      {session && session.phase === 'lost' && (
        <LostScreen
          session={session}
          onRestart={backToMenu}
          onLeaderboard={() => setShowLeaderboard(true)}
        />
      )}
      {session && session.phase === 'won' && (
        <WonScreen session={session} onExit={() => { onVictory(session); backToMenu(); }} />
      )}

      {showLeaderboard && <LeaderboardModal onClose={() => setShowLeaderboard(false)} />}
    </main>
  );
}

function MenuScreen({ hasSave, onContinue, onNewGameStart, onLeaderboard, soundOn, onToggleSound }: {
  hasSave: boolean;
  onContinue: () => void;
  onNewGameStart: (heroId: HeroDef['id']) => void;
  onLeaderboard: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
}) {
  const [showHeroes, setShowHeroes] = useState(false);
  return (
    <section className="screen menu-screen">
      <button className="sound-toggle" onClick={onToggleSound} aria-label="Звук">
        {soundOn ? '🔊' : '🔇'}
      </button>
      <div className="logo-block">
        <div className="logo-title">BURGER<br />GAME</div>
        <div className="logo-sub">BURGER SOLUTIONS<sup className="tm">TM</sup></div>
      </div>
      {!showHeroes && (
        <div className="menu-buttons">
          {hasSave && (
            <button className="pixel-btn primary" onClick={() => { playClick(); onContinue(); }}>
              Продолжить
            </button>
          )}
          <button className="pixel-btn" onClick={() => { playClick(); setShowHeroes(true); }}>
            Новая игра
          </button>
          <button className="pixel-btn" onClick={() => { playClick(); onLeaderboard(); }}>
            Рейтинг
          </button>
        </div>
      )}
      {showHeroes && (
        <HeroSelect
          onStart={(id) => { setShowHeroes(false); onNewGameStart(id); }}
          onBack={() => setShowHeroes(false)}
        />
      )}
      <div className="dev-logo">лого разраба</div>
    </section>
  );
}

function HeroSelect({ onStart, onBack }: {
  onStart: (id: HeroDef['id']) => void;
  onBack: () => void;
}) {
  const [picked, setPicked] = useState<HeroDef | null>(null);
  return (
    <section className="screen hero-select">
      <h2 className="screen-title">Выбери героя</h2>
      <div className="hero-list">
        {HEROES.map(h => (
          <div key={h.id} className={`hero-row ${picked?.id === h.id ? 'open' : ''}`}>
            <button
              className="pixel-btn hero-row-btn"
              onClick={() => { playClick(); setPicked(picked?.id === h.id ? null : h); }}
            >
              <span className="hero-icon">{h.icon}</span> {h.name}
            </button>
            {picked?.id === h.id && (
              <div className="hero-details">
                <div className="hero-desc">{h.description}</div>
                <ul className="stat-list">
                  <li>HP: <b>{h.health}</b></li>
                  <li>Урон: <b>{h.damage}</b></li>
                  <li>Шанс крита: <b>{h.criticalChance}%</b></li>
                  <li>Шанс уклонения: <b>{h.missChance}%</b></li>
                  <li>Вампиризм: <b>{h.lifesteal}%</b></li>
                  <li>Регенерация: <b>{h.regeneration}</b></li>
                </ul>
                <div className="skill-info">{HERO_SKILL_INFO[h.id]}</div>
                <button className="pixel-btn primary" onClick={() => { playClick(); onStart(h.id); }}>
                  Продолжить
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
      <button className="pixel-btn" onClick={() => { playClick(); onBack(); }}>Назад</button>
    </section>
  );
}

function IntroScreen({ session, onContinue, onExit }: {
  session: GameSession;
  onContinue: () => void;
  onExit: () => void;
}) {
  return (
    <section className="screen intro-screen">
      <div className="intro-block intro-drop intro-drop-1">
        <div className="intro-hello">Добро пожаловать в...</div>
      </div>

      <div className="intro-block intro-drop intro-drop-2">
        <div className="intro-location">
          {session.location?.icon} {session.location?.name}
        </div>
        <div className="intro-desc">{session.location?.description}</div>
      </div>

      {session.locationEffects.length > 0 && (
        <div className="intro-block intro-effects intro-drop intro-drop-3">
          <div className="intro-effects-title">Эффекты локации:</div>
          <ul>
            {session.locationEffects.map((e, i) => <li key={i}>{e}</li>)}
          </ul>
        </div>
      )}

      <div className="screen-actions">
        <button className="pixel-btn primary" onClick={() => { playClick(); onContinue(); }}>Продолжить</button>
        <button className="pixel-btn" onClick={() => { playClick(); onExit(); }}>Выход</button>
      </div>
    </section>
  );
}

type Popup = {
  target: 'hero' | 'boss';
  value: number;
  kind: 'damage' | 'heal';
  icon?: string;
  sound?: () => void;
};

function BattleScreen({ session, rerender, persist, onExit }: {
  session: GameSession;
  rerender: () => void;
  persist: (s: GameSession) => Promise<void>;
  onExit: () => void;
}) {
  const { player, boss } = session;
  if (!boss) return null;

  const [heroAttacking, setHeroAttacking] = useState(false);
  const [bossAttacking, setBossAttacking] = useState(false);
  const [currentPopup, setCurrentPopup] = useState<Popup | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const wait = (ms: number) => new Promise<void>(resolve => window.setTimeout(resolve, ms));

  const showEvent = async (target: 'hero' | 'boss', before: number, after: number, sound?: () => void, icon?: string) => {
    const delta = Math.round(after - before);
    if (!delta) return;
    sound?.();
    setCurrentPopup({ target, value: Math.abs(delta), kind: delta > 0 ? 'heal' : 'damage', icon });
    rerender();
    await wait(760);
    setCurrentPopup(null);
    await wait(120);
  };

  const act = (fn: () => void) => {
    if (busyRef.current) return;
    fn(); rerender(); persist(session);
  };

  const doAttack = async () => {
    if (busyRef.current || session.phase !== 'battle' || !session.boss) return;
    busyRef.current = true; setBusy(true);
    try {
      // 1. Удар героя
      const p0 = session.player.health, b0 = session.boss.health;
      setHeroAttacking(true); playAttack(); await wait(280);
      session.playerStrikeStep(); rerender();
      const b1 = session.boss?.health ?? b0;
      await showEvent('boss', b0, b1);
      const p1 = session.player.health;
      await showEvent('hero', p0, p1, p1 > p0 ? playRegen : undefined, p1 > p0 ? '💕' : undefined);
      setHeroAttacking(false);
      if (session.phase !== 'battle' || !session.boss || session.boss.health <= 0 || session.player.health <= 0) {
        session.resolveBattleOutcome(); rerender(); await persist(session); return;
      }

      // 2. Ответ босса
      const hpBeforeBoss = session.player.health, bossBeforeBoss = session.boss.health;
      setBossAttacking(true); playBossAttack(); await wait(280);
      session.bossStrikeStep(); rerender();
      const hpAfterBoss = session.player.health, bossAfterBoss = session.boss.health;
      await showEvent('hero', hpBeforeBoss, hpAfterBoss);
      await showEvent('boss', bossBeforeBoss, bossAfterBoss);
      setBossAttacking(false);
      if (session.player.health <= 0 || !session.boss || session.boss.health <= 0) {
        session.resolveBattleOutcome(); rerender(); await persist(session); return;
      }
      if (session.phase !== 'battle') return;

      // 3. Эффекты конца хода по очереди
      const runStatus = async (step: () => void, sound: () => void, icon: string) => {
        if (session.phase !== 'battle' || !session.boss) return;
        const ph = session.player.health, bh = session.boss.health;
        step(); rerender();
        const ph2 = session.player.health, bh2 = session.boss.health;
        await showEvent('hero', ph, ph2, ph2 !== ph ? sound : undefined, icon);
        await showEvent('boss', bh, bh2, bh2 !== bh ? sound : undefined, icon);
        if (session.player.health <= 0 || !session.boss || session.boss.health <= 0) session.resolveBattleOutcome();
      };

      await runStatus(() => session.bossEndSkillStep(), playBossAttack, '👿');
      await runStatus(() => session.regenStep(), playRegen, '💕');
      await runStatus(() => session.poisonStep(), playPoison, '🦠');
      await runStatus(() => session.bleedStep(), playBleed, '🩸');
      session.bossChargeStep();
      session.resolveBattleOutcome();
      rerender(); await persist(session);
    } finally {
      setHeroAttacking(false); setBossAttacking(false);
      busyRef.current = false; setBusy(false); rerender();
    }
  };

  const totalHp = Math.max(1, player.health + boss.health);
  const playerPct = Math.max(0, Math.min(100, (player.health / totalHp) * 100));
  const bossPct = Math.max(0, Math.min(100, (boss.health / totalHp) * 100));

  const playerEffects: string[] = [];
  if (player.poison) playerEffects.push('🦠');
  if (player.bleeding) playerEffects.push('🩸');
  if (player.stanTimer > 0) playerEffects.push('💤');
  if (player.silence) playerEffects.push('🔇');
  if (player.regeneration > 0) playerEffects.push('💕');
  if (player.lifesteal > 0) playerEffects.push('🦇');
  if (player.returnalValue > 0) playerEffects.push('🤕');

  const bossEffects: string[] = [];
  if (boss.poison) bossEffects.push('🦠');
  if (boss.bleeding) bossEffects.push('🩸');
  if (boss.stanTimer > 0) bossEffects.push('💤');
  if (boss.resurrection) bossEffects.push('🧟');
  if (boss.regeneration > 0) bossEffects.push('💕');
  if (boss.returnalValue > 0) bossEffects.push('🤕');

  return (
    <section className="screen battle-screen">
      <div className="tug-hp">
        <div className="tug-hp-bar">
          <div className="tug-hp-player" style={{ width: `${playerPct}%` }} />
          <div className="tug-hp-boss" style={{ width: `${bossPct}%` }} />
        </div>
        <div className="tug-hp-labels">
          <span>{player.icon} {Math.max(0, Math.round(player.health))}</span>
          <span>{boss.icon} {Math.max(0, Math.round(boss.health))}</span>
        </div>
      </div>

      <div className="battle-arena">
        <div className={`fighter hero-fighter ${heroAttacking ? 'hero-attack' : ''} ${bossAttacking ? 'hero-hit' : ''}`}>
          <div className="fighter-icon">{player.icon}</div>
          <div className="effects">{playerEffects.join(' ')}</div>
          <div className="fighter-name">{player.name}</div>
          <div className="fighter-stats">
            <div>
              HP <b>{Math.max(0, Math.round(player.health))}</b>
              {currentPopup?.target === 'hero' && (
                <span className={`damage-popup ${currentPopup.kind === 'heal' ? 'heal' : ''}`}>
                  {currentPopup.kind === 'heal' ? '+' : '-'}{currentPopup.value}
                  {currentPopup.icon ? ` ${currentPopup.icon}` : ''}
                </span>
              )}
            </div>
            <div>Урон <b>{player.damage}</b></div>
            <div>Крит <b>{player.criticalChance}%</b></div>
            <div>Уклонение <b>{player.missChance}%</b></div>
            <div>Вампиризм <b>{player.lifesteal}%</b></div>
            <div>Реген <b>{player.regeneration}</b></div>
            <div>Обратка <b>{player.returnalValue}%</b></div>
          </div>
        </div>
        <div className="vs">VS</div>
        <div className={`fighter boss-fighter ${heroAttacking ? 'boss-hit' : ''} ${bossAttacking ? 'boss-attack' : ''}`}>
          <div className="fighter-icon">{boss.icon}</div>
          <div className="effects">{bossEffects.join(' ')}</div>
          <div className="fighter-name">{boss.name}</div>
          <div className="fighter-stats">
            <div>
              HP <b>{Math.max(0, Math.round(boss.health))}</b>
              {currentPopup?.target === 'boss' && (
                <span className={`damage-popup ${currentPopup.kind === 'heal' ? 'heal' : ''}`}>
                  {currentPopup.kind === 'heal' ? '+' : '-'}{currentPopup.value}
                  {currentPopup.icon ? ` ${currentPopup.icon}` : ''}
                </span>
              )}
            </div>
            <div>Урон <b>{boss.damage}</b></div>
            <div>Крит <b>{boss.criticalChance}%</b></div>
            <div>Уклонение <b>{boss.missChance}%</b></div>
            <div>Вампиризм <b>{boss.lifesteal}%</b></div>
            <div>Реген <b>{boss.regeneration}</b></div>
            <div>Обратка <b>{boss.returnalValue}%</b></div>
          </div>
        </div>
      </div>

      <div className="battle-actions">
        <button className="pixel-btn" onClick={doAttack} disabled={busy}>Атака</button>
        <button
          className="pixel-btn"
          onClick={() => {
            if (busy || player.silence || player.stanTimer > 0 || player.cooldown > 0) { playNotNow(); return; }
            playSkill(player.heroId);
            act(() => session.playerSkill());
          }}
        >
          {player.skillName} {player.cooldown > 0 ? `(${player.cooldown})` : ''}
        </button>
        <button
          className="pixel-btn"
          onClick={() => {
            if (busy || player.item === 'Пусто') { playNotNow(); return; }
            act(() => session.useItem());
          }}
        >
          {player.item === 'Пусто' ? 'Нет предмета' : player.item}
        </button>
      </div>

      <div className="battle-log">
        <div className="log-title">ЛОГИ БОЯ</div>
        {session.log.slice(0, 12).map((l: LogLine) => (
          <div key={l.id} className={`log-line ${l.kind}`}>{l.text}</div>
        ))}
      </div>

      <button className="pixel-btn exit-btn" onClick={() => { playClick(); onExit(); }}>Выход</button>
    </section>
  );
}

function LostScreen({ session, onRestart, onLeaderboard }: {
  session: GameSession;
  onRestart: () => void;
  onLeaderboard: () => void;
}) {
  return (
    <section className="screen center-screen">
      <div className="big-icon">☠</div>
      <h2 className="screen-title">Ты проиграл</h2>
      <div className="screen-actions">
        <button className="pixel-btn primary" onClick={() => { playClick(); onRestart(); }}>Начать сначала</button>
        <button className="pixel-btn" onClick={() => { playClick(); onLeaderboard(); }}>Рейтинг</button>
      </div>
      <div className="battle-log" style={{ width: '100%', maxWidth: 520 }}>
        <div className="log-title">ЛОГИ БОЯ</div>
        {session.log.slice(0, 12).map((l: LogLine) => (
          <div key={l.id} className={`log-line ${l.kind}`}>{l.text}</div>
        ))}
      </div>
    </section>
  );
}

function VictoryScreen({ session, rerender, persist, onExit }: {
  session: GameSession;
  rerender: () => void;
  persist: (s: GameSession) => Promise<void>;
  onExit: () => void;
}) {
  const choose = (kind: 'items' | 'stats') => {
    session.chooseShop(kind);
    rerender();
    persist(session);
  };
  return (
    <section className="screen center-screen">
      <div className="big-icon">✦</div>
      <h2 className="screen-title">Босс повержен</h2>
      <p>Выбирай магазин</p>
      <div className="shop-choices">
        <button className="pixel-btn shop-btn" onClick={() => { playStasShop(); choose('items'); }}>Лавка Серого Стаса</button>
        <button className="pixel-btn shop-btn" onClick={() => { playBratShop(); choose('stats'); }}>Братишкино логово</button>
      </div>
      <button className="pixel-btn exit-btn" onClick={() => { playClick(); onExit(); }}>Выход</button>
    </section>
  );
}

function ShopScreen({ session, rerender, persist, onExit }: {
  session: GameSession;
  rerender: () => void;
  persist: (s: GameSession) => Promise<void>;
  onExit: () => void;
}) {
  const pickBuff = (b: BuffDef) => { session.chooseBuff(b); rerender(); persist(session); };
  const pickItem = (i: ItemDef) => { session.chooseItem(i); rerender(); persist(session); };
  return (
    <section className="screen center-screen">
      <h2 className="screen-title">
        {session.shopChoice === 'items' ? 'Лавка Серого Стаса' : 'Братишкино логово'}
      </h2>
      <p>Выбери один</p>
      <div className="shop-items">
        {session.shopChoice === 'items' && session.itemOffers.map(i => (
          <button key={i.name} className="pixel-btn shop-item" onClick={() => { playShopItem(); pickItem(i); }}>
            <b>{i.name}</b><span>{i.description}</span>
          </button>
        ))}
        {session.shopChoice === 'stats' && session.buffOffers.map(b => (
          <button key={b.name} className="pixel-btn shop-item" onClick={() => { playShopItem(); pickBuff(b); }}>
            <b>{b.name}</b><span>{b.description}</span>
          </button>
        ))}
      </div>
      <button className="pixel-btn exit-btn" onClick={() => { playClick(); onExit(); }}>Выход</button>
    </section>
  );
}

function ShopResultScreen({ session, rerender, persist, onExit }: {
  session: GameSession;
  rerender: () => void;
  persist: (s: GameSession) => Promise<void>;
  onExit: () => void;
}) {
  const gain = session.lastShopGain;
  const p = session.player;

  return (
    <section className="screen center-screen">
      <div className="fighter-icon">{p.icon}</div>
      <h2 className="screen-title">Получено</h2>
      {gain && (
        <div className="gain-box">
          <b>{gain.name}</b>
          <p>{gain.description}</p>
          <ul className="stat-list">
            <li>HP: <b>{Math.round(p.health)}</b></li>
            <li>Урон: <b>{p.damage}</b></li>
            <li>Шанс крита: <b>{p.criticalChance}%</b></li>
            <li>Шанс уклонения: <b>{p.missChance}%</b></li>
            <li>Вампиризм: <b>{p.lifesteal}%</b></li>
            <li>Регенерация: <b>{p.regeneration}</b></li>
            <li>Обратка: <b>{p.returnalValue}%</b></li>
          </ul>
        </div>
      )}
      <div className="screen-actions">
        <button
          className="pixel-btn primary"
          onClick={() => { playClick(); session.nextFight(); rerender(); persist(session); }}
        >
          Продолжить
        </button>
        <button className="pixel-btn" onClick={() => { playClick(); onExit(); }}>Выход</button>
      </div>
    </section>
  );
}

function WonScreen({ session, onExit }: { session: GameSession; onExit: () => void }) {
  return (
    <section className="screen center-screen">
      <div className="big-icon">🏆</div>
      <h2 className="screen-title">Король Макар повержен!</h2>
      <p>Ты прошёл девять побед и добрался до финала.</p>
      <div className="screen-actions">
        <button className="pixel-btn primary" onClick={() => { playClick(); onExit(); }}>В меню</button>
      </div>
    </section>
  );
}

function LeaderboardModal({ onClose }: { onClose: () => void }) {
  const [rows, setRows] = useState<LeaderboardEntry[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    getLeaderboard().then(setRows).catch((e: any) => setErr(e?.message ?? String(e)));
  }, []);
  return (
    <div className="modal-backdrop" onClick={() => { playClick(); onClose(); }}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h3>Топ-50 игроков</h3>
        {err && <p className="error">{err}</p>}
        {!rows && !err && <p>Загрузка…</p>}
        {rows && rows.length === 0 && <p>Пока никто не играл.</p>}
        {rows && rows.map((r, idx) => (
          <div key={r.vk_id} className="lb-row">
            <span>#{idx + 1} {r.first_name ?? 'Игрок'} {r.last_name ?? ''}</span>
            <b>{r.wins} 🏆</b>
          </div>
        ))}
        <button className="pixel-btn" onClick={() => { playClick(); onClose(); }}>Закрыть</button>
      </div>
    </div>
  );
}