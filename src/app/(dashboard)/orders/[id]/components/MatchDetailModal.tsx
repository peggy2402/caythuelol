'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Swords, X } from 'lucide-react';
import { calculateKDA, calculateTeamStats } from './orderHelpers';

interface MatchDetailModalProps {
  selectedMatchDetail: any;
  isLoading?: boolean;
  onClose: () => void;
  order: any;
  dDragonVersion: string;
}

// Module-level image cache so already-decoded champion/item icons render at 100% opacity instantly.
const loadedImageUrls = new Set<string>();
const inflightPreloads = new Map<string, Promise<void>>();
let dDragonPreconnected = false;

function ensureDDragonPreconnect() {
  if (dDragonPreconnected || typeof document === 'undefined') return;
  dDragonPreconnected = true;
  const href = 'https://ddragon.leagueoflegends.com';
  if (!document.querySelector(`link[rel="preconnect"][href="${href}"]`)) {
    const link = document.createElement('link');
    link.rel = 'preconnect';
    link.href = href;
    link.crossOrigin = 'anonymous';
    document.head.appendChild(link);
  }
}

function collectMatchImageUrls(detail: any, dDragonVersion: string): string[] {
  if (!detail) return [];
  const urls = new Set<string>();

  if (Array.isArray(detail.players?.all_players)) {
    for (const p of detail.players.all_players) {
      const icon = p?.assets?.agent?.small || p?.assets?.agent?.bust;
      if (typeof icon === 'string' && icon.trim()) {
        urls.add(icon.trim());
      }
    }
  } else if (Array.isArray(detail.info?.participants) && dDragonVersion) {
    for (const p of detail.info.participants) {
      if (p?.championName) {
        urls.add(
          `https://ddragon.leagueoflegends.com/cdn/${dDragonVersion}/img/champion/${p.championName}.png`
        );
      }
      const items = [p.item0, p.item1, p.item2, p.item3, p.item4, p.item5, p.item6];
      for (const itemId of items) {
        if (typeof itemId === 'number' && itemId > 0) {
          urls.add(
            `https://ddragon.leagueoflegends.com/cdn/${dDragonVersion}/img/item/${itemId}.png`
          );
        }
      }
    }
  }

  return Array.from(urls);
}

function preloadSingleImage(url: string): Promise<void> {
  if (loadedImageUrls.has(url)) return Promise.resolve();
  const existing = inflightPreloads.get(url);
  if (existing) return existing;

  const promise = new Promise<void>((resolve) => {
    const img = new window.Image();
    img.decoding = 'async';
    const done = () => {
      loadedImageUrls.add(url);
      inflightPreloads.delete(url);
      resolve();
    };
    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(done).catch(done);
      } else {
        done();
      }
    };
    img.onerror = () => {
      inflightPreloads.delete(url);
      resolve();
    };
    img.src = url;
  });

  inflightPreloads.set(url, promise);
  return promise;
}

export function preloadMatchImages(detail: any, dDragonVersion: string): Promise<void> {
  if (typeof window === 'undefined' || !detail) return Promise.resolve();
  ensureDDragonPreconnect();
  const urls = collectMatchImageUrls(detail, dDragonVersion);
  if (urls.length === 0) return Promise.resolve();
  return Promise.all(urls.map(preloadSingleImage)).then(() => undefined);
}

function FastGameImage({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className: string;
}) {
  const [loaded, setLoaded] = useState(() => loadedImageUrls.has(src));

  useEffect(() => {
    if (loadedImageUrls.has(src)) {
      setLoaded(true);
    }
  }, [src]);

  return (
    <div className="relative w-full h-full bg-zinc-800/90 overflow-hidden">
      {!loaded && <div className="absolute inset-0 bg-zinc-800 animate-pulse" />}
      <img
        src={src}
        alt={alt}
        decoding="async"
        fetchPriority="high"
        onLoad={() => {
          loadedImageUrls.add(src);
          setLoaded(true);
        }}
        onError={() => setLoaded(true)}
        className={`${className} transition-opacity duration-150 ${loaded ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
}

function MatchDetailSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8" aria-busy="true" aria-label="Đang tải chi tiết trận đấu">
      {[0, 1].map((teamIdx) => (
        <div key={teamIdx} className="space-y-3">
          <div
            className={`flex justify-between items-center pb-2 border-b ${
              teamIdx === 0 ? 'border-blue-500/30' : 'border-red-500/30'
            }`}
          >
            <div className="flex items-center gap-2">
              <div className="h-5 w-24 rounded-md bg-zinc-800 animate-pulse" />
              <div className="h-5 w-20 rounded bg-zinc-800/80 animate-pulse" />
            </div>
            <div className="h-4 w-20 rounded bg-zinc-800 animate-pulse" />
          </div>

          <div className="space-y-2">
            {[0, 1, 2, 3, 4].map((rowIdx) => (
              <div
                key={rowIdx}
                className="flex gap-3 p-3 rounded-xl border border-zinc-800/60 bg-zinc-900/50"
              >
                <div className="w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-lg bg-zinc-800 animate-pulse" />
                <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                  <div className="flex justify-between items-start gap-2">
                    <div className="space-y-1.5 flex-1">
                      <div className="h-3.5 w-32 rounded bg-zinc-800 animate-pulse" />
                      <div className="h-2.5 w-20 rounded bg-zinc-800/70 animate-pulse" />
                    </div>
                    <div className="space-y-1.5 items-end flex flex-col">
                      <div className="h-3.5 w-16 rounded bg-zinc-800 animate-pulse" />
                      <div className="h-2.5 w-12 rounded bg-zinc-800/70 animate-pulse" />
                    </div>
                  </div>
                  <div className="flex gap-1">
                    {[0, 1, 2, 3, 4, 5].map((slot) => (
                      <div
                        key={slot}
                        className="w-6 h-6 sm:w-7 sm:h-7 rounded bg-zinc-800/90 animate-pulse shrink-0"
                      />
                    ))}
                    <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-zinc-800/90 ml-1 animate-pulse shrink-0" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function MatchDetailModal({
  selectedMatchDetail,
  isLoading = false,
  onClose,
  order,
  dDragonVersion,
}: MatchDetailModalProps) {
  const isOpen = Boolean(selectedMatchDetail) || isLoading;
  const [assetsReady, setAssetsReady] = useState(false);
  const [mobileTeamTab, setMobileTeamTab] = useState<'BLUE' | 'RED'>('BLUE');

  // Pre-warm all champion/agent/item images for existing match_history details in the background
  useEffect(() => {
    if (!order?.match_history || !Array.isArray(order.match_history)) return;
    ensureDDragonPreconnect();
    const timer = setTimeout(() => {
      for (const m of order.match_history.slice(0, 8)) {
        if (m?.detail) {
          void preloadMatchImages(m.detail, dDragonVersion);
        }
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [order?.match_history, dDragonVersion]);

  // Close on ESC key (desktop) + prevent background scroll when open
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Parallel image preload gate (max 450ms so cached/fast assets appear atomically in 1 frame)
  const imageUrls = useMemo(
    () => collectMatchImageUrls(selectedMatchDetail, dDragonVersion),
    [selectedMatchDetail, dDragonVersion]
  );

  useEffect(() => {
    if (!selectedMatchDetail) {
      setAssetsReady(false);
      return;
    }

    const allAlreadyCached = imageUrls.every((u) => loadedImageUrls.has(u));
    if (allAlreadyCached || imageUrls.length === 0) {
      setAssetsReady(true);
      return;
    }

    let active = true;
    setAssetsReady(false);

    const preloadPromise = preloadMatchImages(selectedMatchDetail, dDragonVersion);
    const timeoutPromise = new Promise<void>((resolve) => setTimeout(resolve, 450));

    void Promise.race([preloadPromise, timeoutPromise]).then(() => {
      if (active) setAssetsReady(true);
    });

    return () => {
      active = false;
    };
  }, [selectedMatchDetail, dDragonVersion, imageUrls]);

  if (!isOpen || typeof document === 'undefined') return null;

  const targetName = (
    order?.details?.ingame_name ||
    order?.details?.account_username ||
    ''
  )
    .toLowerCase()
    .replace(/\s/g, '')
    .replace('#', '');

  const showSkeleton = isLoading || !selectedMatchDetail || !assetsReady;

  return createPortal(
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-4 animate-in fade-in duration-150"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết trận đấu"
    >
      <div
        className="bg-zinc-950 border border-zinc-800 rounded-2xl w-full max-w-4xl max-h-[min(780px,calc(100dvh-2rem))] overflow-hidden flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-3.5 sm:p-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-900/95 shrink-0">
          <h3 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
            <Swords className="w-5 h-5 text-yellow-500 shrink-0" /> Chi tiết trận đấu
          </h3>
          <div className="flex items-center gap-2.5 shrink-0">
            <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-zinc-800 border border-zinc-700 text-[10px] font-mono font-semibold text-zinc-400">
              ESC
            </kbd>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng chi tiết trận đấu"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-6 space-y-6">
          {showSkeleton ? (
            <MatchDetailSkeleton />
          ) : (
            (() => {
              // TRƯỜNG HỢP 1: TRẬN ĐẤU VALORANT (HenrikDev format)
              if (selectedMatchDetail.players?.all_players) {
                const allPlayers = selectedMatchDetail.players.all_players;
                const bluePlayers = allPlayers.filter((p: any) => p.team?.toLowerCase() === 'blue');
                const redPlayers = allPlayers.filter((p: any) => p.team?.toLowerCase() === 'red');
                const blueWon = selectedMatchDetail.teams?.blue?.has_won;
                const redWon = selectedMatchDetail.teams?.red?.has_won;
                const blueRounds = selectedMatchDetail.teams?.blue?.rounds_won ?? 0;
                const redRounds = selectedMatchDetail.teams?.red?.rounds_won ?? 0;

                const ValTeamBlock = ({ players, color, title, won, rounds }: any) => (
                  <div className="space-y-3">
                    <div
                      className={`flex justify-between items-center pb-2 border-b ${
                        color === 'blue' ? 'border-blue-500/30' : 'border-red-500/30'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className={`font-bold ${color === 'blue' ? 'text-blue-400' : 'text-red-400'}`}>
                          {title}
                        </span>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${
                            won
                              ? 'bg-green-500/10 text-green-400 border-green-500/20'
                              : 'bg-red-500/10 text-red-400 border-red-500/20'
                          }`}
                        >
                          {won ? 'Chiến Thắng' : 'Thất Bại'} ({rounds} Rounds)
                        </span>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {players.map((p: any, idx: number) => {
                        const pFull = `${p.name || ''}#${p.tag || ''}`.toLowerCase().replace(/\s/g, '');
                        const isMe =
                          targetName && (pFull.includes(targetName) || targetName.includes(p.name?.toLowerCase()));
                        const agentIcon = p.assets?.agent?.small || p.assets?.agent?.bust || '';

                        return (
                          <div
                            key={idx}
                            className={`flex items-center gap-2.5 sm:gap-3 p-2 sm:p-3 rounded-xl border transition-colors ${
                              isMe
                                ? 'bg-yellow-500/10 border-yellow-500/50'
                                : 'bg-zinc-900/50 border-zinc-800/50 hover:bg-zinc-900'
                            }`}
                          >
                            <div className="relative w-9 h-9 sm:w-12 sm:h-12 shrink-0 bg-zinc-800 rounded-lg overflow-hidden border border-zinc-700 flex items-center justify-center">
                              {agentIcon ? (
                                <FastGameImage src={agentIcon} alt={p.character} className="w-full h-full object-cover" />
                              ) : (
                                <span className="text-[11px] sm:text-xs font-bold text-zinc-400">{p.character?.slice(0, 2)}</span>
                              )}
                              <div className="hidden sm:block absolute bottom-0 right-0 bg-black/80 text-[9px] text-white px-1 rounded-tl font-mono">
                                {p.level || p.character}
                              </div>
                            </div>
                            <div className="flex-1 min-w-0 flex flex-col justify-between gap-1">
                              <div className="flex justify-between items-start">
                                <div className="min-w-0 pr-2">
                                  <div
                                    className={`text-sm font-bold truncate ${
                                      isMe ? 'text-yellow-400' : 'text-white'
                                    }`}
                                  >
                                    {p.name}#{p.tag} {isMe && '(Tôi)'}
                                  </div>
                                  <div className="text-[11px] text-zinc-400 flex items-center gap-1.5">
                                    <span className="font-semibold text-blue-300">{p.character}</span>
                                    {p.currenttier_patched && (
                                      <span className="text-zinc-500">• {p.currenttier_patched}</span>
                                    )}
                                  </div>
                                </div>
                                <div className="text-right shrink-0">
                                  <div
                                    className={`text-sm font-mono font-bold ${
                                      isMe ? 'text-yellow-200' : 'text-white'
                                    }`}
                                  >
                                    {p.stats?.kills}/<span className="text-red-400">{p.stats?.deaths}</span>/
                                    {p.stats?.assists}
                                  </div>
                                  <div className="text-[10px] font-bold text-zinc-500">
                                    {calculateKDA(
                                      p.stats?.kills ?? 0,
                                      p.stats?.deaths ?? 0,
                                      p.stats?.assists ?? 0
                                    )}{' '}
                                    KDA • {p.stats?.score} pts
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );

                return (
                  <div className="space-y-3.5 sm:space-y-4">
                    {/* Compact Scoreboard Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400 bg-zinc-900/60 px-3 py-2.5 rounded-xl border border-zinc-800">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-white font-bold">{selectedMatchDetail.metadata?.map}</span>
                        <span>•</span>
                        <span className="text-cyan-400 font-bold">{selectedMatchDetail.metadata?.mode}</span>
                        <span>•</span>
                        <span className="text-zinc-300 font-mono whitespace-nowrap">
                          {Math.floor((selectedMatchDetail.metadata?.game_length || 0) / 60)}p
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 font-mono font-extrabold text-sm whitespace-nowrap">
                        <span className="text-blue-400">{blueRounds}</span>
                        <span className="text-zinc-600">:</span>
                        <span className="text-red-400">{redRounds}</span>
                      </div>
                    </div>

                    {/* Mobile (< md) Segmented Team Switcher — 1 tap switch, zero endless scrolling */}
                    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-zinc-900 border border-zinc-800 md:hidden">
                      <button
                        type="button"
                        onClick={() => setMobileTeamTab('BLUE')}
                        className={`py-2 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                          mobileTeamTab === 'BLUE'
                            ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40 shadow-sm'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        <span>Blue Team</span>
                        <span className="font-mono text-[11px] opacity-85">({blueRounds})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setMobileTeamTab('RED')}
                        className={`py-2 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap ${
                          mobileTeamTab === 'RED'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-sm'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        <span>Red Team</span>
                        <span className="font-mono text-[11px] opacity-85">({redRounds})</span>
                      </button>
                    </div>

                    {/* Mobile Single-Team View */}
                    <div className="md:hidden">
                      {mobileTeamTab === 'BLUE' ? (
                        <ValTeamBlock
                          players={bluePlayers}
                          color="blue"
                          title="Blue Team"
                          won={blueWon}
                          rounds={blueRounds}
                        />
                      ) : (
                        <ValTeamBlock
                          players={redPlayers}
                          color="red"
                          title="Red Team"
                          won={redWon}
                          rounds={redRounds}
                        />
                      )}
                    </div>

                    {/* Desktop 2-Column Side-by-Side View */}
                    <div className="hidden md:grid md:grid-cols-2 md:gap-8">
                      <ValTeamBlock
                        players={bluePlayers}
                        color="blue"
                        title="Blue Team"
                        won={blueWon}
                        rounds={blueRounds}
                      />
                      <ValTeamBlock
                        players={redPlayers}
                        color="red"
                        title="Red Team"
                        won={redWon}
                        rounds={redRounds}
                      />
                    </div>
                  </div>
                );
              }

              // TRƯỜNG HỢP 2: TRẬN ĐẤU LEAGUE OF LEGENDS (Riot format)
              if (selectedMatchDetail.info?.participants) {
                const teams = calculateTeamStats(selectedMatchDetail.info.participants);
                const blueTeam = selectedMatchDetail.info.participants.filter((p: any) => p.teamId === 100);
                const redTeam = selectedMatchDetail.info.participants.filter((p: any) => p.teamId === 200);

                const TeamBlock = ({ teamId, players, color, title }: any) => {
                  const isWin = players.length > 0 ? players[0].win : false;
                  return (
                    <div className="space-y-3">
                      <div
                        className={`flex justify-between items-center pb-2 border-b ${
                          color === 'blue' ? 'border-blue-500/30' : 'border-red-500/30'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span className={`font-bold ${color === 'blue' ? 'text-blue-400' : 'text-red-400'}`}>
                            {title}
                          </span>
                          {players.length > 0 && (
                            <span
                              className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${
                                isWin
                                  ? 'bg-green-500/10 text-green-400 border-green-500/20'
                                  : 'bg-red-500/10 text-red-400 border-red-500/20'
                              }`}
                            >
                              {isWin ? 'Chiến Thắng' : 'Thất Bại'}
                            </span>
                          )}
                        </div>
                        <span className="text-sm font-mono text-white">
                          {teams[teamId]?.kills ?? 0} /{' '}
                          <span className="text-red-400">{teams[teamId]?.deaths ?? 0}</span> /{' '}
                          {teams[teamId]?.assists ?? 0}
                        </span>
                      </div>
                      <div className="space-y-2">
                        {players.map((p: any, idx: number) => {
                          const pName = (p.riotIdGameName || p.summonerName || '')
                            .toLowerCase()
                            .replace(/\s/g, '');
                          const pTag = (p.riotIdTagline || '').toLowerCase();
                          const fullName = pName + pTag;
                          const isMe =
                            targetName && (fullName.includes(targetName) || targetName.includes(pName));
                          const champSrc = `https://ddragon.leagueoflegends.com/cdn/${dDragonVersion}/img/champion/${p.championName}.png`;

                          return (
                            <div
                              key={idx}
                              className={`flex gap-3 p-3 rounded-xl border transition-colors ${
                                isMe
                                  ? 'bg-yellow-500/10 border-yellow-500/50'
                                  : 'bg-zinc-900/50 border-zinc-800/50 hover:bg-zinc-900'
                              }`}
                            >
                              <div
                                className={`relative w-12 h-12 sm:w-14 sm:h-14 shrink-0 rounded-lg overflow-hidden border ${
                                  isMe ? 'border-yellow-500' : 'border-zinc-700'
                                }`}
                              >
                                <FastGameImage src={champSrc} alt={p.championName} className="w-full h-full object-cover" />
                                <div className="absolute bottom-0 right-0 bg-black/80 text-[10px] text-white px-1 rounded-tl border-t border-l border-zinc-700 font-mono">
                                  {p.champLevel}
                                </div>
                              </div>
                              <div className="flex-1 min-w-0 flex flex-col justify-between gap-1.5">
                                <div className="flex justify-between items-start">
                                  <div className="min-w-0 pr-2">
                                    <div
                                      className={`text-sm font-bold truncate leading-tight ${
                                        isMe ? 'text-yellow-400' : 'text-white'
                                      }`}
                                    >
                                      {p.riotIdGameName || p.summonerName} {isMe && '(Tôi)'}
                                    </div>
                                    <div className="text-[10px] text-zinc-500 truncate leading-tight">
                                      {p.championName}
                                    </div>
                                  </div>
                                  <div className="text-right shrink-0">
                                    <div
                                      className={`text-sm font-mono font-bold leading-tight ${
                                        isMe ? 'text-yellow-200' : 'text-white'
                                      }`}
                                    >
                                      {p.kills}/<span className="text-red-400">{p.deaths}</span>/{p.assists}
                                    </div>
                                    <div className="text-[10px] font-bold text-zinc-500 leading-tight">
                                      {calculateKDA(p.kills, p.deaths, p.assists)} KDA
                                    </div>
                                  </div>
                                </div>
                                <div className="flex gap-1 overflow-x-auto no-scrollbar">
                                  {[p.item0, p.item1, p.item2, p.item3, p.item4, p.item5].map((itemId, i) => (
                                    <div
                                      key={i}
                                      className={`w-6 h-6 sm:w-7 sm:h-7 rounded bg-zinc-800 border overflow-hidden shrink-0 ${
                                        isMe ? 'border-yellow-500/30' : 'border-zinc-700'
                                      }`}
                                    >
                                      {itemId > 0 && (
                                        <FastGameImage
                                          src={`https://ddragon.leagueoflegends.com/cdn/${dDragonVersion}/img/item/${itemId}.png`}
                                          alt="Item"
                                          className="w-full h-full object-cover"
                                        />
                                      )}
                                    </div>
                                  ))}
                                  <div
                                    className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-zinc-800 border overflow-hidden ml-1 shrink-0 ${
                                      isMe ? 'border-yellow-500/30' : 'border-zinc-700'
                                    }`}
                                  >
                                    {p.item6 > 0 && (
                                      <FastGameImage
                                        src={`https://ddragon.leagueoflegends.com/cdn/${dDragonVersion}/img/item/${p.item6}.png`}
                                        alt="Trinket"
                                        className="w-full h-full object-cover"
                                      />
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                };

                return (
                  <div className="space-y-3.5 sm:space-y-4">
                    {/* Mobile (< md) Segmented Team Switcher for LOL */}
                    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-zinc-900 border border-zinc-800 md:hidden">
                      <button
                        type="button"
                        onClick={() => setMobileTeamTab('BLUE')}
                        className={`py-2 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                          mobileTeamTab === 'BLUE'
                            ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40 shadow-sm'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        Blue Team ({teams[100]?.kills ?? 0} kills)
                      </button>
                      <button
                        type="button"
                        onClick={() => setMobileTeamTab('RED')}
                        className={`py-2 px-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                          mobileTeamTab === 'RED'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-sm'
                            : 'text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        Red Team ({teams[200]?.kills ?? 0} kills)
                      </button>
                    </div>

                    <div className="md:hidden">
                      {mobileTeamTab === 'BLUE' ? (
                        <TeamBlock teamId={100} players={blueTeam} color="blue" title="Blue Team" />
                      ) : (
                        <TeamBlock teamId={200} players={redTeam} color="red" title="Red Team" />
                      )}
                    </div>

                    <div className="hidden md:grid md:grid-cols-2 md:gap-8">
                      <TeamBlock teamId={100} players={blueTeam} color="blue" title="Blue Team" />
                      <TeamBlock teamId={200} players={redTeam} color="red" title="Red Team" />
                    </div>
                  </div>
                );
              }

              // Fallback: Nếu không đúng cấu trúc chi tiết
              return (
                <div className="text-center py-12 text-zinc-400 space-y-2">
                  <p className="font-bold text-white text-base">Thông tin tổng quan trận đấu</p>
                  <p className="text-xs text-zinc-500">Mã trận: {selectedMatchDetail.matchId || 'Không xác định'}</p>
                  <pre className="text-left text-xs bg-zinc-900 p-4 rounded-xl border border-zinc-800 overflow-x-auto text-zinc-300 font-mono mt-4">
                    {JSON.stringify(selectedMatchDetail, null, 2)}
                  </pre>
                </div>
              );
            })()
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
