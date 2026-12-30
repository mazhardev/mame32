import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { PageMeta } from '@/components/PageMeta';
import { gameDescription, gameTitle } from '@/utils/seo';
import { GameShell } from '@/components/game/GameShell';
import { GameCard } from '@/components/GameCard';
import { getGame, getPlayableGames, getRelatedGames } from '@/data/gameCatalog';
import { categoryName, getCategory } from '@/data/categories';
import { collectionPath, collectionsForGame, primaryHub } from '@/data/collections';
import { FaqSection } from '@/components/FaqSection';
import { CollectionLinks } from '@/components/CollectionLinks';
import { categoryLabel, gameFaqs, hubLinkText } from '@/seo/content';
import { RichText } from '@/components/RichText';
import {
  clearProgress,
  getProgressRecord,
  getStats,
  isFavorite,
  subscribe,
  toggleFavorite,
} from '@/storage/StorageService';
import { getAchievementState } from '@/achievements/AchievementService';
import type { AchievementRecord, GameProgressRecord, GameStatistics } from '@/types';
import { formatDuration, formatNumber, formatRelative } from '@/utils/format';
import { bugReportMailto, gameRequestMailto } from '@/utils/support';
import { readGameDetails } from '@/hooks/gameDetails';

export default function GameDetailPage() {
  const { gameId = '' } = useParams();
  const game = getGame(gameId);
  // Suspends until the game's description, controls and instructions have loaded.
  const details = game ? readGameDetails(game) : undefined;
  const fullGame = useMemo(
    () => (game && details ? { ...game, ...details } : undefined),
    [game, details],
  );
  const [stats, setStats] = useState<GameStatistics | null>(null);
  const [achievements, setAchievements] = useState<AchievementRecord[]>([]);
  const [progress, setProgress] = useState<GameProgressRecord | null>(null);
  const [fav, setFav] = useState(() => isFavorite(gameId));

  const related = useMemo(() => (game ? getRelatedGames(game, 6) : []), [game]);
  const collections = useMemo(
    () => (game ? collectionsForGame(game, getPlayableGames()) : []),
    [game],
  );
  const hub = useMemo(() => (game ? primaryHub(game, getPlayableGames()) : undefined), [game]);

  useEffect(() => {
    if (!game) return;
    const load = () => {
      void getStats(game.id).then(setStats);
      void getAchievementState().then((rows) =>
        setAchievements(rows.filter((r) => r.gameId === game.id)),
      );
      void getProgressRecord(game.id).then(setProgress);
      setFav(isFavorite(game.id));
    };
    load();
    return subscribe('*', load);
  }, [game]);

  if (!game || !fullGame) {
    return (
      <div className="container">
        <PageMeta title="Game not found" noindex />
        <div className="empty-state">
          <div className="emoji">🎮</div>
          <p>That game does not exist.</p>
          <Link className="btn btn-primary" style={{ marginTop: 16 }} to="/games/">
            Browse games
          </Link>
        </div>
      </div>
    );
  }

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <div className="container stack">
      <PageMeta
        fullTitle={gameTitle(game)}
        description={gameDescription(game)}
        noindex={game.status !== 'available'}
      />

      <nav className="small muted" aria-label="Breadcrumb">
        <Link to="/games/">Games</Link> ·{' '}
        <Link to={`/categories/${game.category}/`}>{categoryName(game.category)}</Link> ·{' '}
        {hub && (
          <>
            <Link to={collectionPath(hub.slug)}>{hub.name}</Link> ·{' '}
          </>
        )}
        <span>{game.title}</span>
      </nav>

      <div className="detail-layout">
        <div className="stack">
          {game.status === 'available' ? (
            <GameShell game={fullGame} />
          ) : (
            <div className="empty-state">
              <div className="emoji">🚧</div>
              <h2 style={{ fontSize: '1.2rem' }}>{game.title} is planned</h2>
              <p className="small" style={{ marginTop: 8 }}>
                This game is in the catalog roadmap but is not playable yet. It is listed so you can
                see everything that is coming.
              </p>
              <Link className="btn btn-primary" style={{ marginTop: 16 }} to="/games/">
                Play something else
              </Link>
            </div>
          )}

          <section className="card" id="instructions">
            <div className="row" style={{ justifyContent: 'space-between', marginBottom: 12 }}>
              <h2 style={{ fontSize: '1.15rem' }}>How to Play</h2>
              <button
                className={`btn btn-sm${fav ? ' btn-primary' : ''}`}
                onClick={() => setFav(toggleFavorite(game.id))}
                aria-pressed={fav}
              >
                {fav ? '♥ Favorited' : '♡ Add to favorites'}
              </button>
            </div>

            <p className="muted small">
              <RichText text={fullGame.fullDescription} />
            </p>
            {hub && (
              <p className="small" style={{ marginTop: 8 }}>
                Part of{' '}
                <Link className="text-link" to={collectionPath(hub.slug)}>
                  {hubLinkText(hub.name)}
                </Link>{' '}
                in{' '}
                <Link className="text-link" to={`/categories/${game.category}/`}>
                  {categoryLabel(getCategory(game.category)).toLowerCase()}
                </Link>
                .
              </p>
            )}

            <hr className="divider" />

            <h3 style={{ fontSize: '0.95rem', marginBottom: 8 }}>Objective</h3>
            <p className="small muted">{fullGame.instructions.objective}</p>

            <h3 style={{ fontSize: '0.95rem', margin: '16px 0 8px' }}>Steps</h3>
            <ul className="instructions-list">
              {fullGame.instructions.howToPlay.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ul>

            {fullGame.instructions.scoring && (
              <>
                <h3 style={{ fontSize: '0.95rem', margin: '16px 0 8px' }}>Scoring</h3>
                <p className="small muted">{fullGame.instructions.scoring}</p>
              </>
            )}

            {fullGame.instructions.difficultyNotes && (
              <>
                <h3 style={{ fontSize: '0.95rem', margin: '16px 0 8px' }}>Difficulty</h3>
                <p className="small muted">{fullGame.instructions.difficultyNotes}</p>
              </>
            )}

            {fullGame.instructions.tips && fullGame.instructions.tips.length > 0 && (
              <>
                <h3 style={{ fontSize: '0.95rem', margin: '16px 0 8px' }}>Tips</h3>
                <ul className="instructions-list">
                  {fullGame.instructions.tips.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              </>
            )}
          </section>

          {game.status === 'available' && (
            <FaqSection
              faqs={gameFaqs(fullGame, {
                games: related,
                hub: hub && { slug: hub.slug, name: hub.name },
              })}
            />
          )}
        </div>

        <aside className="stack" style={{ gap: 'var(--space-4)' }}>
          <section className="card card-tight">
            <h2 style={{ fontSize: '1rem', marginBottom: 10 }}>Controls</h2>
            {fullGame.controls.keyboard && fullGame.controls.keyboard.length > 0 && (
              <div style={{ marginBottom: 10 }}>
                <div className="tiny faint" style={{ marginBottom: 5 }}>
                  KEYBOARD
                </div>
                <ul className="instructions-list">
                  {fullGame.controls.keyboard.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
            {fullGame.controls.mouse && fullGame.controls.mouse.length > 0 && (
              <div style={{ marginBottom: 10 }}>
                <div className="tiny faint" style={{ marginBottom: 5 }}>
                  MOUSE
                </div>
                <ul className="instructions-list">
                  {fullGame.controls.mouse.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
            {fullGame.controls.touch && fullGame.controls.touch.length > 0 && (
              <div>
                <div className="tiny faint" style={{ marginBottom: 5 }}>
                  TOUCH
                </div>
                <ul className="instructions-list">
                  {fullGame.controls.touch.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
            <hr className="divider" />
            <div className="row wrap" style={{ gap: 6 }}>
              <span className={`badge badge-${game.difficulty}`}>{game.difficulty}</span>
              <span className="badge">{categoryName(game.category)}</span>
              <span className="badge">~{game.estimatedMinutes} min</span>
              {game.multiplayer === 'local-multiplayer' && <span className="badge">2 players</span>}
              {game.multiplayer === 'vs-ai' && <span className="badge">vs computer</span>}
              {game.supportsTouch && <span className="badge">Touch</span>}
              {game.supportsKeyboard && <span className="badge">Keyboard</span>}
            </div>
          </section>

          {progress && (
            <section className="card card-tight">
              <h2 style={{ fontSize: '1rem', marginBottom: 8 }}>Saved progress</h2>
              <p className="small muted">
                {progress.label ??
                  (progress.percent != null
                    ? `${Math.round(progress.percent)}% complete`
                    : progress.level != null
                      ? `Level ${progress.level}`
                      : 'Saved game available')}
              </p>
              <p className="tiny faint" style={{ marginTop: 4 }}>
                Updated {formatRelative(progress.updatedAt)}
              </p>
              <button
                className="btn btn-danger btn-sm"
                style={{ marginTop: 10 }}
                onClick={() => {
                  if (window.confirm('Delete the saved progress for this game?')) {
                    void clearProgress(game.id);
                  }
                }}
              >
                Delete save
              </button>
            </section>
          )}

          {stats && stats.gamesStarted > 0 && (
            <section className="card card-tight">
              <h2 style={{ fontSize: '1rem', marginBottom: 10 }}>Your statistics</h2>
              <div className="stack" style={{ gap: 6 }}>
                {stats.highScore !== null && (
                  <div className="result-row">
                    <span>Personal best</span>
                    <strong>{formatNumber(stats.highScore)}</strong>
                  </div>
                )}
                <div className="result-row">
                  <span>Games played</span>
                  <strong>{stats.gamesStarted}</strong>
                </div>
                {stats.wins + stats.losses + stats.draws > 0 && (
                  <div className="result-row">
                    <span>W / L / D</span>
                    <strong>
                      {stats.wins} / {stats.losses} / {stats.draws}
                    </strong>
                  </div>
                )}
                {stats.bestWinStreak > 0 && (
                  <div className="result-row">
                    <span>Best win streak</span>
                    <strong>{stats.bestWinStreak}</strong>
                  </div>
                )}
                <div className="result-row">
                  <span>Time played</span>
                  <strong>{formatDuration(stats.totalPlayTime)}</strong>
                </div>
                <div className="result-row">
                  <span>Last played</span>
                  <strong>{formatRelative(stats.lastPlayed)}</strong>
                </div>
              </div>
            </section>
          )}

          {achievements.length > 0 && (
            <section className="card card-tight">
              <h2 style={{ fontSize: '1rem', marginBottom: 10 }}>
                Achievements ({unlockedCount}/{achievements.length})
              </h2>
              <div className="stack" style={{ gap: 8 }}>
                {achievements.map((a) => {
                  const def = game.achievements?.find((d) => d.id === a.achievementId);
                  if (!def) return null;
                  return (
                    <div key={a.achievementId} className="row" style={{ gap: 10 }}>
                      <span
                        style={{ fontSize: '1.1rem', opacity: a.unlocked ? 1 : 0.55 }}
                        aria-hidden="true"
                      >
                        {a.unlocked ? (def.icon ?? '🏆') : '🔒'}
                      </span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: 'block', fontSize: '0.85rem', fontWeight: 550 }}>
                          {def.name}
                          {!a.unlocked && <span className="sr-only"> (locked)</span>}
                        </span>
                        <span className="tiny muted">{def.description}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
          <section className="card card-tight">
            <h2 style={{ fontSize: '1rem', marginBottom: 6 }}>Need help?</h2>
            <p className="small muted">
              Found a bug in {game.title}, or have an idea for a new game? We read every message.
            </p>
            <div className="row wrap" style={{ marginTop: 10, gap: 8 }}>
              <a className="btn btn-sm" href={bugReportMailto(game.title)}>
                Report a bug
              </a>
              <a className="btn btn-sm" href={gameRequestMailto()}>
                Request a game
              </a>
            </div>
          </section>
        </aside>
      </div>

      {related.length > 0 && (
        <section>
          <div className="section-head">
            <h2>Related games</h2>
          </div>
          <div className="game-grid">
            {related.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        </section>
      )}

      {collections.length > 0 && (
        <section>
          <div className="section-head">
            <h2>Find more games like {game.title}</h2>
          </div>
          <CollectionLinks collections={collections} label={`Collections with ${game.title}`} />
        </section>
      )}
    </div>
  );
}
