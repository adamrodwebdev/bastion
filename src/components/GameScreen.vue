<template>
  <section
    class="game"
    :class="[
      'layout-' + layout,
      {
        'is-paused': paused,
        'is-coop': coop,
        'is-touch': touchLayout,
        'overlay-top': overlaySide === 'top',
        'overlay-bottom': overlaySide === 'bottom',
      },
    ]"
    :style="stageStyle"
    aria-labelledby="game-title"
  >
    <h1 id="game-title" class="sr-only">
      Bastion —
      {{ training ? $t('training.lessons.' + training + '.title') : $t('briefing.level', { n: levelNumber }) }}
    </h1>

    <CoachBubble
      v-if="coachText && !end && touchLayout"
      :text="coachText"
      :next="coachNext"
      @dismiss="dismissCoach"
      @next="ackCoach"
    />
    <div v-if="spot && coachText && !end" class="spotlight" :style="spot" aria-hidden="true"></div>

    <div class="game-layout">
      <!-- Board ------------------------------------------------------- -->
      <div ref="boardWrap" class="board-wrap">
        <div ref="frame" class="board-frame">
          <!-- HUD: a strip above the map on phones, plaques on the map's corners on larger screens -->
          <div class="hud">
            <div class="hud-stats">
              <div class="stat" :class="{ 'is-hit': livesHit }">
                <AppIcon name="heart" class="stat-icon stat-icon--lives" />
                <span class="stat-label">{{ $t('hud.lives') }}</span>
                <span :key="'l' + hud.lives" class="stat-value is-bump">{{ hud.lives }}</span>
              </div>
              <div v-for="p in hud.players" :key="p.id" class="stat" :class="coop ? 'stat--p' + p.id : ''">
                <AppIcon name="coin" class="coin-icon" />
                <span class="stat-label">{{ coop ? playerName(p.id) : $t('hud.gold') }}</span>
                <span :key="'g' + p.gold" class="stat-value is-bump">{{ p.gold }}</span>
              </div>
              <div class="stat">
                <AppIcon name="wave" class="stat-icon" />
                <span class="stat-label">{{ $t('hud.wave') }}</span>
                <span :key="'w' + hud.wave" class="stat-value is-bump">{{ hud.wave }}/{{ hud.total }}</span>
              </div>
            </div>
            <div class="hud-controls">
              <button
                type="button"
                class="icon-btn"
                data-tutorial="pause"
                :aria-label="paused ? $t('hud.resume') : $t('hud.pause')"
                :title="paused ? $t('hud.resume') : $t('hud.pause')"
                :disabled="!!end"
                @click="togglePause"
              >
                <AppIcon :name="paused ? 'play' : 'pause'" />
              </button>
              <button
                type="button"
                class="icon-btn icon-btn--text"
                data-tutorial="speed"
                :aria-label="$t('hud.speed', { n: speed })"
                :title="$t('hud.speed', { n: speed })"
                :disabled="!!end"
                @click="cycleSpeed"
              >
                ×{{ speed }}
              </button>
              <button
                type="button"
                class="icon-btn hud-sound"
                :aria-label="$store.muted ? $t('app.unmute') : $t('app.mute')"
                :title="$store.muted ? $t('app.unmute') : $t('app.mute')"
                :aria-pressed="$store.muted ? 'true' : 'false'"
                @click="$actions.toggleMute()"
              >
                <AppIcon :name="$store.muted ? 'mute' : 'sound'" />
              </button>
              <button
                v-if="!training"
                type="button"
                class="icon-btn hud-save"
                :aria-label="$t('hud.save')"
                :title="$t('hud.save')"
                :disabled="!!end"
                @click="saveAndQuit"
              >
                <AppIcon name="save" />
              </button>
            </div>
          </div>

          <div ref="stage" class="board-stage">
            <canvas
              ref="canvas"
              class="board"
              :class="{ 'is-aiming': !!aiming }"
              :style="{ cursor: boardCursor }"
              tabindex="0"
              role="application"
              :aria-label="$t('hud.board')"
              aria-describedby="board-help"
              @pointerdown="onPointerDown"
              @pointermove="onPointerMove"
              @pointerleave="hover = null"
              @keydown="onKeyDown"
              @contextmenu.prevent="cancelOnBoard"
            ></canvas>
            <p id="board-help" class="sr-only">{{ $t('hud.keys') }}</p>
            <p class="sr-only" aria-live="polite">{{ announce }}</p>

            <!-- Interface laid on the map, placed from grid cells (see cellPx) -->
            <div class="board-ui">
              <div v-if="boss" class="boss-bar" role="status">
                <span class="boss-name"><AppIcon name="skull" /> {{ $t('chapters.c' + level.chapter + '.boss') }}</span>
                <span class="boss-track"
                  ><span class="boss-fill" :style="{ width: boss.ratio * 100 + '%' }"></span
                ></span>
              </div>

              <button
                v-for="(f, i) in flags"
                :key="f.key"
                type="button"
                class="call-flag"
                :class="{ 'is-early': hud.state === 'running' }"
                :style="f.style"
                :data-tutorial="touchLayout && i === 0 ? 'wave' : null"
                :aria-label="hud.state === 'running' ? $t('hud.callFlag', { n: hud.bonus }) : $t('hud.startFirst')"
                :title="hud.state === 'running' ? $t('hud.callFlag', { n: hud.bonus }) : $t('hud.startFirst')"
                @click="startWave"
              >
                <span class="call-flag-ring" :style="{ '--p': hud.ratio }" aria-hidden="true"></span>
                <span class="call-flag-face" aria-hidden="true">
                  <AppIcon name="horn" />
                  <small v-if="hud.bonus">+{{ hud.bonus }}</small>
                </span>
              </button>

              <!-- Touch screens: the next wave on a chip by the flag (no wave button there) -->
              <button
                v-if="waveChip"
                type="button"
                class="wave-chip"
                :class="{ 'is-left': waveChip.left }"
                :style="waveChip.style"
                data-tutorial="next-wave"
                :aria-label="$t('hud.nextWaveAria')"
                :aria-expanded="waveCard ? 'true' : 'false'"
                @click="waveCard = !waveCard"
              >
                <span v-for="g in nextWave.slice(0, 2)" :key="g.type" class="wave-chip-group"
                  ><SpriteIcon kind="enemy" :type="g.type" :px="22" />×{{ g.count }}</span
                >
                <span v-if="nextWave.length > 2" class="wave-chip-more">+{{ nextWave.length - 2 }}</span>
              </button>
              <div
                v-if="waveCard && waveChip"
                class="wave-card"
                :style="waveChip.cardStyle"
                role="dialog"
                :aria-label="$t('hud.nextWave')"
              >
                <div class="wave-card-head">
                  <strong>{{ $t('hud.waveOf', { n: hud.wave + 1, total: hud.total }) }}</strong>
                  <button
                    type="button"
                    class="btn-close btn-close--sm"
                    :aria-label="$t('tower.deselect')"
                    @click="waveCard = false"
                  >
                    <AppIcon name="close" />
                  </button>
                </div>
                <ul class="wave-card-list" role="list">
                  <li v-for="g in nextWave" :key="g.type">
                    <SpriteIcon kind="enemy" :type="g.type" :px="30" />{{ g.count }} ×
                    {{ $t('enemies.' + g.type + '.name') }}
                  </li>
                </ul>
                <p class="wave-card-hint">{{ $t('hud.flagHint') }}</p>
              </div>

              <!-- Touch build: the tower previewed on its tile -->
              <span v-if="trayGhost" class="tray-ghost" :style="trayGhost" aria-hidden="true"
                ><SpriteIcon :type="trayPick" :px="Math.round(board.tile * 1.25)"
              /></span>

              <div v-if="touchLayout && aiming" class="aim-chip" role="status">
                <span class="aim-chip-text"
                  ><strong>{{ $t('powers.' + aiming + '.name') }}</strong> · {{ $t('powers.aimTouch') }}</span
                >
                <button
                  type="button"
                  class="btn-close btn-close--sm"
                  :aria-label="$t('powers.cancelAim')"
                  @click="aiming = null"
                >
                  <AppIcon name="close" />
                </button>
              </div>

              <div
                v-if="radial"
                class="radial"
                :class="'radial--' + radial.mode"
                :style="radial.style"
                role="group"
                :aria-label="$t('hud.buildMenu')"
              >
                <button
                  v-for="item in radial.items"
                  :key="item.type"
                  type="button"
                  class="radial-opt"
                  :class="{ 'is-poor': !item.affordable }"
                  :data-tutorial="'shop-' + item.type"
                  :style="item.style"
                  :aria-label="$t('towers.' + item.type + '.name') + ', ' + item.cost + ' ' + $t('hud.gold')"
                  :title="$t('towers.' + item.type + '.desc')"
                  @click="pickTower(item.type)"
                  @pointerenter="radialHover = item.type"
                  @pointerleave="radialHover = null"
                  @focus="radialHover = item.type"
                  @blur="radialHover = null"
                >
                  <SpriteIcon :type="item.type" :px="radial.icon" />
                  <span class="radial-cost"><AppIcon name="coin" class="coin-icon" />{{ item.cost }}</span>
                  <kbd v-if="item.key" class="radial-key" aria-hidden="true">{{ item.key }}</kbd>
                </button>
              </div>
            </div>
          </div>

          <!-- Larger screens: Gontran floats on the map too, on the half away from the tile in play,
               so a bubble that comes or goes never moves the board -->
          <CoachBubble
            v-if="coachText && !end && !touchLayout"
            :class="'coach--' + coachSide"
            :text="coachText"
            :next="coachNext"
            @dismiss="dismissCoach"
            @next="ackCoach"
          />

          <!-- Phones held upright: the build tray and the tower panel lie on the map, on the side away from the tile -->
          <div v-if="layout === 'phone' && !end" class="stage-overlays">
            <Transition :name="'sheet-' + (overlaySide || 'bottom')">
              <BuildTray
                v-if="tray"
                key="tray"
                :class="'overlay--' + tray.placement"
                :items="shopItems"
                :pick="trayPick"
                :placement="tray.placement"
                :shake="trayShake"
                :shake-key="trayShakeK"
                @pick="pickTower"
                @close="clearSelection"
              />
              <TowerPanel
                v-else-if="towerInfo"
                key="panel"
                compact
                :class="'overlay--' + sheetSide"
                :info="towerInfo"
                @upgrade="upgrade"
                @sell="sell"
                @targeting="setTargeting"
                @close="clearSelection"
              />
            </Transition>
          </div>

          <div v-if="paused && !end" class="board-overlay board-overlay--soft">
            <div class="pause-card card">
              <h2 class="pause-title">{{ $t('hud.paused') }}</h2>
              <button type="button" class="btn btn-primary btn-lg" @click="togglePause">{{ $t('hud.resume') }}</button>
              <button type="button" class="btn btn-secondary" @click="restart">{{ $t('end.retry') }}</button>
              <button v-if="training" type="button" class="btn btn-ghost" @click="quit">
                {{ $t('training.quit') }}
              </button>
              <button v-else type="button" class="btn btn-ghost" @click="saveAndQuit">{{ $t('hud.save') }}</button>
            </div>
          </div>

          <EndPanel
            v-if="end"
            :result="end"
            @next="nextLevel"
            @retry="restart"
            @levels="toLevels"
            @revive="revive"
            @double="doubleCrowns"
          />
        </div>

        <!-- One size in every state: the button centred under the map, what comes next beside it -->
        <div v-if="!touchLayout" class="wave-bar">
          <button
            type="button"
            class="btn btn-primary btn-wave"
            :class="{ 'is-pulsing': hud.canStart && hud.state === 'prepare' }"
            :disabled="!hud.canStart"
            data-tutorial="wave"
            @click="startWave"
          >
            <!-- All the labels share one cell: the button keeps the width of the longest one -->
            <span class="btn-wave-labels">
              <span :class="{ 'is-on': waveLabel === 'first' }">{{ $t('hud.startFirst') }}</span>
              <span class="btn-stack" :class="{ 'is-on': waveLabel === 'next' }">
                <span>{{ $t('hud.callNext', { s: countdownText }) }}</span>
                <small v-if="hud.bonus">{{ $t('hud.earlyBonus', { n: hud.bonus }) }}</small>
              </span>
              <span :class="{ 'is-on': waveLabel === 'running' }">{{ $t('hud.waveRunning') }}</span>
              <span :class="{ 'is-on': waveLabel === 'last' }">{{ $t('hud.lastWave') }}</span>
            </span>
            <kbd aria-hidden="true">␣</kbd>
          </button>
          <div v-if="nextWave.length && hud.canStart" class="next-wave" data-tutorial="next-wave">
            <span class="next-wave-label">{{ $t('hud.nextWave') }}</span>
            <ul class="next-wave-list" role="list">
              <li v-for="g in waveGroups.shown" :key="g.type" class="chip" :title="$t('enemies.' + g.type + '.name')">
                <SpriteIcon kind="enemy" :type="g.type" :px="20" />×{{ g.count }}
                <span class="sr-only">{{ $t('enemies.' + g.type + '.name') }}</span>
              </li>
              <li v-if="waveGroups.more.length" class="chip" :title="waveGroups.moreText">
                +{{ waveGroups.more.length }}
                <span class="sr-only">{{ waveGroups.moreText }}</span>
              </li>
            </ul>
          </div>
        </div>

        <p v-if="coop && p2Card" class="p2-card">
          <span class="player-dot player-dot--2" aria-hidden="true"></span>
          <span class="p2-card-text">{{ p2Card }}</span>
        </p>
      </div>

      <!-- Sidebar ------------------------------------------------------ -->
      <aside class="sidebar">
        <div v-if="coop" class="player-switch segmented-track" role="group" :aria-label="$t('coop.whoPlays')">
          <button
            v-for="p in [1, 2]"
            :key="p"
            type="button"
            class="segmented-option"
            :class="['player-tab--' + p, { 'is-active': activePlayer === p }]"
            :aria-pressed="activePlayer === p ? 'true' : 'false'"
            @click="setActivePlayer(p)"
          >
            <span class="player-dot" :class="'player-dot--' + p" aria-hidden="true"></span>{{ playerName(p) }}
          </button>
        </div>
        <PowerBar
          :powers="powerList"
          :enabled="hud.state === 'running' && !paused"
          :aiming="aiming"
          @activate="onPower"
        />
        <!-- Phones on their side: the same touch tray and compact panel, in the side column -->
        <Transition v-if="layout === 'landscape'" name="swap" mode="out-in">
          <TowerPanel
            v-if="towerInfo"
            key="panel"
            compact
            :info="towerInfo"
            @upgrade="upgrade"
            @sell="sell"
            @targeting="setTargeting"
            @close="clearSelection"
          />
          <BuildTray
            v-else-if="tray"
            key="tray"
            :items="shopItems"
            :pick="trayPick"
            placement="side"
            :shake="trayShake"
            :shake-key="trayShakeK"
            @pick="pickTower"
            @close="clearSelection"
          />
          <p v-else key="hint" class="panel side-hint">{{ $t('shop.selectCell') }}</p>
        </Transition>
        <Transition v-else-if="!touchLayout" name="swap" mode="out-in">
          <TowerPanel
            v-if="towerInfo"
            :info="towerInfo"
            @upgrade="upgrade"
            @sell="sell"
            @targeting="setTargeting"
            @close="clearSelection"
            @preview="upgradePreview = $event"
          />
          <TowerShop
            v-else
            :items="shopItems"
            :armed-type="armedType"
            :cell-state="cellState"
            :disabled="!!end"
            @pick="pickTower"
            @close="clearSelection"
          />
        </Transition>
        <!-- Larger screens: the level's challenges stay in view (optional goals) -->
        <LevelGoals v-if="!touchLayout && !training" :level="level" :track="coop ? 'coop' : 'solo'" />
        <button v-if="!touchLayout" type="button" class="btn btn-ghost btn-menu" @click="quit">
          <AppIcon name="back" /> {{ $t('hud.menu') }}
        </button>
      </aside>
    </div>
  </section>
</template>

<script>
/**
 * @file Game screen controller (solo and cooperation): connects the engine
 * (Game, Renderer, GameLoop) to the UI and handles mouse, touch and keyboard.
 *
 * Cooperation: both players share the board and the lives, each has his own
 * gold and towers. Player 1 plays with the mouse or by touch; player 2 with
 * the keyboard (his own cursor) or by touch after picking his name in the
 * sidebar.
 */
import SpriteIcon from './SpriteIcon.vue';
import { markRaw } from 'vue';
import {
  Game,
  GameLoop,
  Renderer,
  LevelCatalog,
  Difficulty,
  TowerFactory,
  EnemyFactory,
  COOP_HP,
} from '../core/index.js';
import { achievementsFor, evaluateAchievements, runOf } from '../core/progression/Achievements.js';
import { Tutorial } from '../core/tutorial/Tutorial.js';
import { LESSONS, lessonById, trainingLevel, TrainingScript, TRAINING_REWARD } from '../core/tutorial/Training.js';
import { StoryRepository } from '../core/story/StoryRepository.js';
import { RewardTicket } from '../services/ads/RewardTicket.js';
import { services } from '../services/index.js';
import { FrameSampler } from '../services/FrameSampler.js';
import AppIcon from './AppIcon.vue';
import TowerShop from './TowerShop.vue';
import TowerPanel from './TowerPanel.vue';
import PowerBar from './PowerBar.vue';
import EndPanel from './EndPanel.vue';
import CoachBubble from './CoachBubble.vue';
import BuildTray from './BuildTray.vue';
import LevelGoals from './LevelGoals.vue';
import { arrowStep, keyName, keyPlace } from './keyboard.js';
import { cssPixels } from './fields.js';

const SPEEDS = [1, 2, 3];
const TOWER_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];
const POWER_KEYS = ['q', 'w', 'e', 'r', 't'];

/**
 * Index of the tower key pressed (1 to 0), read from the key's place on the keyboard:
 * on French AZERTY keyboards the digits need Shift, yet the unshifted keys still build.
 */
function towerKeyIndex(evt) {
  const digit = /^(?:Digit|Numpad)(\d)$/.exec(keyPlace(evt))?.[1] ?? keyName(evt);
  return TOWER_KEYS.indexOf(digit);
}

export default {
  name: 'GameScreen',
  components: { AppIcon, TowerShop, TowerPanel, PowerBar, EndPanel, CoachBubble, SpriteIcon, BuildTray, LevelGoals },
  data() {
    return {
      tick: 0,
      hud: {
        lives: 0,
        players: [],
        wave: 0,
        total: 0,
        state: 'prepare',
        canStart: true,
        countdown: 0,
        bonus: 0,
        ratio: 1,
        done: false,
      },
      // Size of the board in CSS pixels, for the interface laid on the map.
      board: { w: 0, h: 0, tile: 1, rotated: false, cols: 16, rows: 9 },
      radialHover: null,
      levelNumber: 1,
      coop: false,
      activePlayer: 1,
      selectedCell: null,
      selectedTowerId: null,
      armedType: null,
      hover: null,
      p2: { col: 8, row: 4 },
      upgradePreview: false,
      aiming: null,
      aimPoint: null,
      speed: 1,
      paused: false,
      livesHit: false,
      end: null,
      coachText: '',
      coachNext: false,
      coachCell: null,
      spot: null,
      spotTarget: null,
      layout: 'wide',
      stageH: 0,
      /** Larger screens: the height the board and the side column share (the page never scrolls). */
      sideH: 0,
      ground: '',
      // Touch build tray: the tower shown by a first tap (a second tap builds it).
      trayPick: null,
      trayShake: null,
      trayShakeK: 0,
      // Touch screens: details of the next wave, opened from the chip by the flag.
      waveCard: false,
      training: null,
      announce: '',
    };
  },
  computed: {
    level() {
      return LevelCatalog.byNumber(this.levelNumber);
    },
    /**
     * The mouse cursor over the board: the hand only over a tile where a click acts (a tower,
     * a free tile), the arrow elsewhere; while aiming, the crosshair of the stylesheet.
     */
    boardCursor() {
      this.tick;
      const game = this.engine.game;
      const cell = this.hover;
      if (this.aiming || this.end || this.paused || !game || !cell) return null;
      return game.map.actsAt(cell.col, cell.row) ? 'pointer' : null;
    },
    selectedTower() {
      this.tick;
      if (!this.selectedTowerId || !this.engine.game) return null;
      return this.engine.game.towers.find((t) => t.id === this.selectedTowerId) || null;
    },
    towerInfo() {
      // Read the refresh counter here too: `selectedTower` keeps returning the
      // same (non-reactive) tower object, so on its own it would never tell
      // this panel that the gold, the level or the price have changed.

      this.tick;
      const t = this.selectedTower;
      if (!t) return null;
      const s = t.stats;
      const stats = [];
      if (t.type === 'barracks')
        stats.push(
          { key: 'soldiers', value: s.soldiers },
          { key: 'hp', value: Math.round(s.hp * this.engine.game.modifier('soldierHp')) },
          { key: 'dps', value: t.dps },
        );
      else if (t.type === 'watch')
        stats.push(
          { key: 'range', value: t.range.toFixed(1) },
          { key: 'buff', value: `+${Math.round(s.rangeBuff * 100)}%` },
        );
      else if (t.type === 'treasury')
        stats.push({ key: 'income', value: Math.round(s.income * this.engine.game.modifier('income')) });
      else
        stats.push(
          { key: 'damage', value: Math.round(s.damage) },
          { key: 'range', value: t.range.toFixed(1) },
          { key: 'dps', value: t.dps },
        );
      stats.push({ key: 'kills', value: t.kills });
      const owner = this.coop ? this.activePlayer : 1;
      return {
        id: t.id,
        type: t.type,
        color: t.constructor.color,
        level: t.level,
        maxLevel: t.baseLevels + (t.constructor.elite ? 1 : 0),
        elite: t.isElite,
        nextElite: t.canUpgrade && t.level >= t.baseLevels,
        eliteLocked: !t.canUpgrade && t.constructor.elite && !t.eliteUnlocked,
        stats,
        canTarget: t.constructor.targets !== 'none',
        canUpgrade: t.canUpgrade,
        upgradePrice: t.upgradePrice,
        affordable: this.engine.game.player(t.owner).gold >= t.upgradePrice,
        sellValue: this.engine.game.sellValue(t),
        targeting: t.targeting.constructor.id,
        mine: !this.coop || t.owner === owner,
      };
    },
    /**
     * Phones, in either orientation: everything is played with the finger on one
     * screen that never scrolls. Building goes through a tray (no radial menu),
     * waves through the flag on the map, and the powers sit in a strip of icons.
     */
    touchLayout() {
      return this.layout !== 'wide';
    },
    /** The touch build tray, open on the free tile the player tapped. */
    tray() {
      this.tick;
      const g = this.engine.game;
      const c = this.selectedCell;
      if (!this.touchLayout || !g || !c || this.end || this.paused || this.aiming || this.selectedTowerId) return null;
      if (!g.map.isBuildable(c.col, c.row)) return null;
      return { placement: this.layout === 'landscape' ? 'side' : this.sideAwayFrom(c) };
    },
    /** Phones held upright: the tower panel lies on the half of the map away from its tower. */
    sheetSide() {
      return this.selectedCell ? this.sideAwayFrom(this.selectedCell) : 'bottom';
    },
    /** Which edge of the map a tray or panel covers (phones held upright), or null. */
    overlaySide() {
      if (this.layout !== 'phone' || this.end) return null;
      if (this.tray) return this.tray.placement;
      return this.towerInfo ? this.sheetSide : null;
    },
    /** The tower previewed by a first tap in the tray, drawn faintly on its tile. */
    trayGhost() {
      if (!this.tray || !this.trayPick || !this.selectedCell) return null;
      const p = this.cellPx(this.selectedCell.col, this.selectedCell.row);
      return { left: `${p.x}px`, top: `${p.y}px` };
    },
    /** Touch screens: the next wave's enemies on a chip by the first flag. */
    waveChip() {
      const f = this.flags[0];
      if (!this.touchLayout || !f || !this.nextWave.length) return null;
      const chipW = 40 + Math.min(2, this.nextWave.length) * 46;
      const left = f.x + 30 + chipW > this.board.w;
      const cardLeft = Math.round(Math.max(8, Math.min(this.board.w - 248, f.x - 40)));
      const cardTop = Math.round(Math.min(this.board.h - 190, f.y + 34));
      return {
        left,
        style: { left: `${left ? f.x - 30 : f.x + 30}px`, top: `${f.y}px` },
        cardStyle: { left: `${cardLeft}px`, top: `${Math.max(8, cardTop)}px` },
      };
    },
    shopItems() {
      this.tick;
      const g = this.engine.game;
      if (!g) return [];
      const gold = g.player(this.coop ? this.activePlayer : 1).gold;
      return TowerFactory.catalogue()
        .filter((c) => g.isTowerAllowed(c.type))
        .map((c, i) => ({
          ...c,
          cost: g.priceOf(c.type),
          affordable: gold >= g.priceOf(c.type),
          key: this.coop ? null : TOWER_KEYS[i],
        }));
    },
    cellState() {
      this.tick;
      const c = this.selectedCell;
      if (!c || !this.engine.game) return 'none';
      return this.engine.game.map.isBuildable(c.col, c.row) ? 'buildable' : 'blocked';
    },
    powerList() {
      this.tick;
      if (!this.engine.game) return [];
      return this.engine.game.powers.powers.map((p) => ({
        id: p.id,
        icon: p.constructor.icon,
        state: p.state,
        ready: p.isReady,
        progress: p.progress,
        seconds: Math.ceil(p.remaining),
      }));
    },
    nextWave() {
      this.tick;
      if (!this.engine.game) return [];
      return this.engine.game.waves.preview().map((g) => ({ ...g, color: EnemyFactory.get(g.type).stats.color }));
    },
    /** Larger screens: the next wave on the bar, four chips at most (the rest gather in a "+n" chip). */
    waveGroups() {
      const all = this.nextWave;
      const shown = all.length > 4 ? all.slice(0, 3) : all;
      const more = all.slice(shown.length);
      return {
        shown,
        more,
        moreText: more.map((g) => `${g.count} × ${this.$t('enemies.' + g.type + '.name')}`).join(', '),
      };
    },
    /** What the wave button says. */
    waveLabel() {
      const h = this.hud;
      if (h.state === 'prepare') return 'first';
      if (h.canStart) return 'next';
      return h.done ? 'last' : 'running';
    },
    /** The countdown on two figures (a figure space before a single digit): the label keeps its width. */
    countdownText() {
      return String(this.hud.countdown).padStart(2, ' ');
    },
    /** Sizes given to the screen's parts: the map's stage on phones, the side column on larger screens. */
    stageStyle() {
      if (this.stageH) return { '--stage-h': this.stageH + 'px', '--stage-ground': this.ground };
      return this.sideH ? { '--side-h': this.sideH + 'px' } : null;
    },
    /** Larger screens: Gontran's bubble lies on the half of the map away from the tile in play. */
    coachSide() {
      const cell = this.selectedCell || this.coachCell;
      return cell && this.board.h ? this.sideAwayFrom(cell) : 'bottom';
    },
    /**
     * Radial build menu around the selected free tile, with the towers of this level.
     * The ring grows with the number of towers; its centre is pushed inside the board
     * so no button leaves the map. When the ring cannot fit (many towers on a small
     * board), the same buttons line up in a tray along the edge away from the tile.
     * @returns {{mode:'ring'|'tray', style:object, icon:number, items:Array<object>}|null}
     */
    radial() {
      this.tick;
      const { w, h, tile } = this.board;
      const g = this.engine.game;
      const c = this.selectedCell;
      // Fingers build from the tray instead (see `tray`).
      if (this.touchLayout) return null;
      if (!g || !c || this.end || this.paused || this.armedType || this.aiming || this.selectedTowerId) return null;
      if (!g.map.isBuildable(c.col, c.row)) return null;
      const items = this.shopItems;
      const n = items.length;
      if (!n) return null;
      const size = n > 6 ? 50 : 56; // buttons stay above the 44 px tap target
      const reach = Math.max(52, tile * 1.1, (size + 6) / (2 * Math.sin(Math.PI / Math.max(2, n))));
      const span = reach + size / 2 + 4;
      const p = this.cellPx(c.col, c.row);
      if (2 * span <= w && 2 * span <= h) {
        const fit = (v, max) => Math.min(max - span, Math.max(span, v));
        return {
          mode: 'ring',
          style: { left: `${fit(p.x, w)}px`, top: `${fit(p.y, h)}px`, '--size': `${size}px` },
          icon: size - 24,
          items: items.map((item, i) => {
            const a = -Math.PI / 2 + (i / n) * Math.PI * 2; // clockwise from the top, in shop order
            const x = (Math.cos(a) * reach).toFixed(1);
            const y = (Math.sin(a) * reach).toFixed(1);
            return { ...item, style: { '--x': `${x}px`, '--y': `${y}px`, animationDelay: `${i * 0.02}s` } };
          }),
        };
      }
      return {
        mode: 'tray',
        style: p.y > h / 2 ? { top: '8px' } : { bottom: '8px' },
        icon: 28,
        items: items.map((item) => ({ ...item, style: {} })),
      };
    },
    /**
     * Call flags: one on each road the next wave will take, on its first tile.
     * Shown whenever the next wave can be launched (before the first one, and
     * during the countdown, when calling it early pays a bonus).
     */
    flags() {
      this.tick;
      const { w, h, cols, rows } = this.board;
      const g = this.engine.game;
      if (!g || this.end || !this.hud.canStart || !w) return [];
      const m = 30; // half a flag plus a margin
      const seen = new Set();
      const flags = [];
      for (const { index } of this.nextRoutes()) {
        const path = g.map.paths[index];
        if (!path) continue;
        // First point of the road inside the board, a little way in.
        let d = 0;
        let pt = path.pointAt(0);
        while (d < path.length && (pt.x < 0.5 || pt.y < 0.5 || pt.x > cols - 0.5 || pt.y > rows - 0.5)) {
          d += 0.25;
          pt = path.pointAt(d);
        }
        pt = path.pointAt(d + 0.35);
        const px = this.worldPx(pt.x, pt.y);
        const left = Math.round(Math.min(w - m, Math.max(m, px.x)));
        const top = Math.round(Math.min(h - m, Math.max(m, px.y)));
        const key = `${left},${top}`;
        if (seen.has(key)) continue;
        seen.add(key);
        flags.push({ key, x: left, y: top, style: { left: `${left}px`, top: `${top}px` } });
      }
      return flags;
    },
    boss() {
      this.tick;
      const g = this.engine.game;
      const b = g && g.enemies.find((e) => e.boss && e.alive);
      return b ? { ratio: b.hpRatio } : null;
    },
    p2Card() {
      this.tick;
      const g = this.engine.game;
      if (!g || !this.coop) return '';
      const t = g.map.towerAt(this.p2.col, this.p2.row);
      if (!t) return this.$t('coop.p2Help');
      const up = t.canUpgrade ? this.$t('coop.p2Upgrade', { n: t.upgradePrice }) : this.$t('tower.max');
      return `${this.$t('towers.' + t.type + '.name')} · ${this.$t('tower.level', { n: t.level })} · ${up}`;
    },
  },
  watch: {
    '$store.theme'(mode) {
      if (this.engine.renderer) this.engine.renderer.setMode(mode);
    },
    /** Phones: the page stops scrolling while the game is on screen (the player stays on the board). */
    touchLayout: {
      handler(on) {
        document.documentElement.classList.toggle('play-locked', on);
      },
      immediate: true,
    },
    /** The portal pauses the game (Playgama overlay or ad): the level stops; the player resumes it. */
    '$store.portalPaused'(paused) {
      if (paused && !this.paused && !this.end) this.togglePause();
    },
  },
  created() {
    // Non-reactive holder for engine objects (kept out of Vue for speed).
    this.engine = markRaw({
      game: null,
      renderer: null,
      loop: null,
      observer: null,
      lastSync: 0,
      size: '',
      tutorial: null,
      // Frame-time summaries, only where a portal collects them (Playgama).
      sampler: null,
    });
    this.levelNumber = this.$store.game.levelNumber;
    this.coop = this.$store.game.track === 'coop';
    this.rewards = { revive: false, double: false };
  },
  mounted() {
    this.setupGame();
    this._onPageHide = () => this.autosave();
    this._onVisibility = () => {
      if (document.hidden) {
        this.autosave();
        if (!this.paused && !this.end) this.togglePause();
      }
    };
    this._onResize = () => this.resize();
    this._onKey = (e) => this.onGlobalKey(e);
    window.addEventListener('pagehide', this._onPageHide);
    document.addEventListener('visibilitychange', this._onVisibility);
    window.addEventListener('resize', this._onResize, { passive: true });
    window.addEventListener('keydown', this._onKey);
    services.ads?.gameplayStart();
    services.audio?.music('battle', { chapter: this.level.chapter });
  },
  beforeUnmount() {
    // Left half-way (save and quit, the menu, home): the level is abandoned at the wave reached.
    if (!this.end) this.reportOutcome('abandoned', 0);
    this.autosave();
    this.$store.savedGame = services.saves.loadGame();
    this.teardown();
    document.documentElement.classList.remove('play-locked');
    window.removeEventListener('pagehide', this._onPageHide);
    document.removeEventListener('visibilitychange', this._onVisibility);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('keydown', this._onKey);
    services.ads?.gameplayStop();
    services.audio?.music('menu');
  },
  methods: {
    // ------------------------------------------------------------- setup
    setupGame() {
      const { resume, levelNumber, loadout } = this.$store.game;
      const track = this.coop ? 'coop' : 'solo';
      let game = null;
      const lesson = this.$store.game.training ? lessonById(this.$store.game.training) : null;
      if (lesson) {
        // Training: its own small map, gentle difficulty, no workshop bonus.
        this.training = lesson.id;
        game = new Game({
          level: trainingLevel(lesson),
          difficulty: Difficulty.get('easy'),
          loadout: lesson.loadout,
          mods: {},
          players: 1,
        });
      }
      if (!game && resume) game = Game.restore(services.saves.loadGame());
      if (!game) {
        const level = LevelCatalog.byNumber(levelNumber) || LevelCatalog.byNumber(1);
        game = new Game({
          level,
          difficulty: Difficulty.get(this.$store.difficulty),
          loadout: loadout && loadout.length ? loadout : services.saves.loadout(track),
          mods: services.saves.mods(),
          players: this.coop ? 2 : 1,
          hpMult: this.coop ? COOP_HP : 1,
        });
      }
      this.coop = game.playerCount === 2;
      this.levelNumber = game.level.number;
      // The portal's level messages name the level (chapter landscape and number, or the lesson).
      services.ads?.enterLevel(
        lesson
          ? { world: 'training', level: lesson.id, resumed: false }
          : { world: game.level.theme, level: String(game.level.number), resumed: Boolean(resume) },
      );
      if (services.ads?.measuresPerformance) this.engine.sampler = markRaw(new FrameSampler());

      const renderer = new Renderer(this.$refs.canvas, game.level);
      renderer.setMode(this.$store.theme);
      renderer.reducedMotion = services.motion.reduced;
      renderer.setOptions({ gore: services.saves.settings.gore, particles: services.saves.settings.particles });
      renderer.attach(game);

      const loop = new GameLoop(
        (dt) => game.update(dt),
        () => this.frame(),
      );

      this.engine.game = markRaw(game);
      this.engine.renderer = markRaw(renderer);
      this.ground = renderer.landscape.groundDark;
      this.engine.loop = markRaw(loop);
      this.bindGameEvents(game);

      if (lesson) {
        this.engine.tutorial = markRaw(new TrainingScript(lesson));
      } else if (services.saves.settings.tutorials && !this.coop) {
        const seenPowers = (id) => services.saves.hasSeen('tutorials', id);
        const newPowers = game.powers.powers.map((p) => p.id).filter((id) => !seenPowers(`power-${id}`));
        this.engine.tutorial = markRaw(new Tutorial({ level: game.level, newPowers, seen: seenPowers }));
      }

      if (typeof ResizeObserver === 'function') {
        this.engine.observer = new ResizeObserver(() => this.resize());
        this.engine.observer.observe(this.$refs.boardWrap);
      }
      this.resize();
      this.sync();
      loop.start();
      if (game.state === 'running' && resume) {
        // Resumed mid-level: start paused so the player can get ready.
        this.paused = true;
        game.paused = true;
      }
      this.$nextTick(() => this.$refs.canvas && this.$refs.canvas.focus({ preventScroll: true }));
    },

    bindGameEvents(game) {
      const t = (k, p) => this.$t(k, p);
      const audio = services.audio;
      // Short vibrations on the phones that allow them (the setting can turn them off).
      const buzz = (ms) => services.haptics?.pulse(ms);
      game.on('waveStart', ({ wave, total, early, bonus }) => {
        this.$actions.toast(early ? t('toast.early', { n: wave, bonus }) : t('toast.waveStart', { n: wave, total }));
        this.announce = t('toast.waveStart', { n: wave, total });
        this.waveCard = false;
        audio?.sfx('horn');
        buzz(22);
        this.autosave();
      });
      game.on('leak', () => {
        buzz(35);
        if (game.lives <= game.maxLives * 0.3) audio?.surge(3, 3);
        this.livesHit = false;
        requestAnimationFrame(() => (this.livesHit = true));
        clearTimeout(this._hitTimer);
        this._hitTimer = setTimeout(() => (this.livesHit = false), 500);
        audio?.sfx('leak');
      });
      game.on('kill', (e) => audio?.sfx(e.boss ? 'bossDown' : 'kill'));
      game.on('hit', ({ kind }) => audio?.sfx('hit-' + kind));
      game.on('build', () => {
        audio?.sfx('build');
        buzz(12);
      });
      game.on('upgrade', () => {
        audio?.sfx('upgrade');
        buzz(16);
      });
      game.on('sell', () => {
        audio?.sfx('sell');
        buzz(10);
      });
      game.on('heal', () => audio?.sfx('heal'));
      game.on('power', ({ id }) => {
        this.$actions.toast(t('toast.power', { power: t('powers.' + id + '.name') }), 'power');
        audio?.sfx('power-' + id);
        buzz(20);
      });
      game.on('won', ({ stars, score }) => this.finish(true, stars, score));
      game.on('lost', ({ score }) => this.finish(false, 0, score));
    },

    finish(won, stars, score) {
      if (this.training) return this.finishTraining(won, stars, score);
      const game = this.engine.game;
      const level = game.level;
      const track = this.coop ? 'coop' : 'solo';
      services.saves.clearGame();
      // Wave messages would cover the result panel.
      this.$store.toasts.splice(0);
      services.audio?.sfx(won ? 'victory' : 'defeat');
      services.audio?.music(won ? 'victory' : 'menu');
      services.ads?.levelEnded(won);
      services.ads?.gameplayStop();
      this.reportOutcome(won ? 'completed' : 'failed', won ? stars : 0);
      const mask = won ? evaluateAchievements(level, runOf(game)) : 0;
      const before = services.saves.achievementsFor(level.number, track);
      const res = services.saves.completeLevel({
        level,
        difficulty: game.difficulty.id,
        won,
        stars,
        score,
        mask,
        track,
      });
      const ids = achievementsFor(level);
      this.end = {
        won,
        stars,
        score,
        crowns: res.crowns,
        challenges: ids.map((id, i) => ({
          id,
          passed: Boolean(mask & (1 << i)),
          newly: Boolean(mask & (1 << i)) && !(before & (1 << i)),
        })),
        newPowers: res.newPowers,
        last: won && level.number === LevelCatalog.count,
        canRevive: !won && !game.revived && services.ads?.rewardedAvailable,
        canDouble: won && res.crowns.total > 0 && services.ads?.rewardedAvailable,
      };
      if (won) services.ads?.happytime();
      services.ads?.reportProgress((services.saves.campaign('solo').completed / LevelCatalog.count) * 100);
      this.clearSelection();
      this.sync();
      for (const id of this.engine.tutorial?.finished || []) services.saves.markSeen('tutorials', id);
      if (won && StoryRepository.beatAfter(level.number) && services.saves.settings.story) {
        this.$actions.showStory(StoryRepository.beatAfter(level.number).id);
      }
    },

    finishTraining(won, stars, score) {
      const id = this.training;
      services.ads?.levelEnded(won);
      services.ads?.gameplayStop();
      this.reportOutcome(won ? 'completed' : 'failed', won ? stars : 0);
      services.audio?.sfx(won ? 'victory' : 'defeat');
      services.audio?.music(won ? 'victory' : 'menu');
      this.$store.toasts.splice(0);
      const crowns = won ? services.saves.completeTraining(id, TRAINING_REWARD) : 0;
      // What a lesson taught needs no repeat in the campaign.
      const taught = { t1: 'basics', t2: 'targeting', t3: 'early' }[id];
      if (won && taught) services.saves.markSeen('tutorials', taught);
      const next = LESSONS[LESSONS.findIndex((l) => l.id === id) + 1] || null;
      this.end = {
        won,
        stars,
        score,
        training: id,
        nextLesson: next ? next.id : null,
        crowns: { total: crowns, parts: crowns ? [{ id: 'training', amount: crowns }] : [] },
        challenges: [],
        newPowers: [],
        last: false,
        canRevive: false,
        canDouble: false,
      };
      this.clearSelection();
      this.sync();
    },

    teardown() {
      const { loop, observer, game } = this.engine;
      if (loop) loop.stop();
      if (observer) observer.disconnect();
      if (game) game.removeAllListeners();
      clearTimeout(this._hitTimer);
      clearTimeout(this._shakeTimer);
    },

    /**
     * Size of the screen used to lay the board out.
     * Phones show and hide their address bar while the page scrolls, which only
     * changes the height: on touch screens the first height is kept so the board
     * never resizes on its own. A new width (rotation, window resized) takes a
     * fresh measurement.
     */
    viewport() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const v = this._viewport;
      const touch = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
      if (!v || !touch || w !== v.w) this._viewport = { w, h };
      return this._viewport;
    },

    resize() {
      const wrap = this.$refs.boardWrap;
      const r = this.engine.renderer;
      if (!wrap || !r) return;
      const vp = this.viewport();
      const portrait = vp.h > vp.w;
      // Portrait phones (and tablets held upright): the map takes 80 % of the screen height.
      const phone = portrait && vp.w < 900;
      const landscapePhone = !portrait && vp.h <= 540;
      const layout = phone ? 'phone' : landscapePhone ? 'landscape' : 'wide';
      if (layout !== this.layout) {
        // Let the new layout reach the page first: the board is measured in it.
        this.layout = layout;
        this.$nextTick(() => this.resize());
        return;
      }
      let maxWidth;
      let maxHeight;
      if (phone || landscapePhone) {
        this.sideH = 0;
        if (!this.stageH) {
          // First pass: give the map's stage a height, so the rest of the screen can be measured around it.
          this.stageH = Math.round(vp.h * 0.6);
          this.$nextTick(() => this.resize());
          return;
        }
        // No scrolling on phones: the stage takes exactly what the HUD, the power strip and the margins leave.
        this.stageH = Math.max(140, Math.floor(vp.h - this.chromeAroundStage()));
        const frame = this.$refs.frame;
        const border = frame ? frame.offsetWidth - frame.clientWidth : 0;
        maxWidth = (phone ? vp.w : wrap.clientWidth) - border;
        maxHeight = this.stageH;
      } else {
        this.stageH = 0;
        // The board and the side column fill the window's height, never more: the page never scrolls.
        this.sideH = portrait ? 0 : Math.floor(this.battleRoom(vp));
        maxWidth = wrap.clientWidth;
        // The map gets what its frame and the wave bar under it leave.
        maxHeight = portrait
          ? vp.h * 0.52
          : Math.max(200, this.sideH - (wrap.offsetHeight - this.$refs.canvas.offsetHeight));
      }
      const key = `${layout}:${Math.round(maxWidth)}x${Math.round(maxHeight)}`;
      if (key === this.engine.size) return;
      this.engine.size = key;
      // The board turns only on screens held upright: never on a wide desktop window.
      r.resize(maxWidth, maxHeight, portrait);
      const map = this.engine.game.map;
      this.board = {
        w: r.cssWidth,
        h: r.cssHeight,
        tile: r.cssTile,
        rotated: r.rotated,
        cols: map.cols,
        rows: map.rows,
      };
    },

    /**
     * Height the screen needs besides the map's stage (HUD strip, power strip,
     * margins, the co-op switch): measured on the page, so it follows the CSS.
     * The stage row has a fixed height (--stage-h), so the rest does not depend on it.
     */
    chromeAroundStage() {
      const section = this.$el;
      const main = section.closest('.app-main');
      const top = section.getBoundingClientRect().top + (main ? main.scrollTop : 0) + window.scrollY;
      const below = main ? cssPixels(getComputedStyle(main).paddingBottom) : 0;
      return top + section.offsetHeight + below - this.stageH;
    },

    /**
     * Larger screens: the height between the top of the battle (under the header) and
     * the page's bottom margin. The board with its wave bar and the side column share
     * it, so the page never scrolls. Gontran floats on the map and the wave bar keeps
     * one size, so it does not change while playing.
     */
    battleRoom(vp) {
      const wrap = this.$refs.boardWrap;
      const main = wrap.closest('.app-main');
      const top = wrap.getBoundingClientRect().top + (main ? main.scrollTop : 0) + window.scrollY;
      const below = main ? cssPixels(getComputedStyle(main).paddingBottom) : 0;
      return vp.h - top - below;
    },

    /** The half of the map away from a tile: trays and panels go there so they never hide it. */
    sideAwayFrom(cell) {
      return this.cellPx(cell.col, cell.row).y > this.board.h * 0.55 ? 'top' : 'bottom';
    },

    /** World point (tiles) → CSS pixels inside the board (handles the rotated phone board). */
    worldPx(x, y) {
      const { tile, rotated, rows } = this.board;
      return rotated ? { x: (rows - y) * tile, y: x * tile } : { x: x * tile, y: y * tile };
    },

    /** Centre of a grid cell in CSS pixels inside the board. */
    cellPx(col, row) {
      return this.worldPx(col + 0.5, row + 0.5);
    },

    /**
     * Roads (and flight lanes) the next wave will take, cached per wave.
     * @returns {Array<{index:number, air:boolean}>}
     */
    nextRoutes() {
      const g = this.engine.game;
      const next = g.waves.waveIndex + 1;
      if (this._routes && this._routes.wave === next) return this._routes.list;
      const list = [];
      for (const group of g.waves.wave(next) || []) {
        const route = { index: group.path, air: Boolean(group.air) };
        if (!list.some((r) => r.index === route.index && r.air === route.air)) list.push(route);
      }
      this._routes = { wave: next, list };
      return list;
    },

    // ------------------------------------------------------------- frame
    frame() {
      const { game, renderer } = this.engine;
      const cursors = this.coop ? [{ ...this.p2, player: 2 }] : [];
      const power = this.aiming ? game.powers.get(this.aiming) : null;
      renderer.render(game, {
        selectedCell: this.selectedCell,
        selectedTower: this.selectedTower,
        hoverCell: this.hover,
        previewType:
          this.armedType || this.radialHover || this.trayPick
            ? TowerFactory.get(this.armedType || this.radialHover || this.trayPick)
            : null,
        telegraph: game.canStartWave && !this.end ? this.nextRoutes() : null,
        upgradePreview: this.upgradePreview,
        aim: power && this.aimPoint ? { ...this.aimPoint, radius: power.constructor.radius } : null,
        cursors,
        coop: this.coop,
        hint: this.coachText && !this.end ? this.coachCell : null,
      });
      const now = performance.now();
      if (now - this.engine.lastSync > 100) this.sync(now);
      const sampler = this.engine.sampler;
      if (sampler) {
        // Only the play counts: a pause, the result panel or a hidden tab cut the measure.
        sampler.frame(now, !this.paused && !this.end && !document.hidden);
        if (sampler.ready) services.ads?.performanceSample(sampler.take(now));
      }
    },

    /**
     * How the level ended, for the portal's analytics.
     * @param {'completed' | 'failed' | 'abandoned'} result
     * @param {number} stars
     */
    reportOutcome(result, stars) {
      const { game } = this.engine;
      if (!game) return;
      services.ads?.levelOutcome({
        result,
        mode: this.training ? 'training' : this.coop ? 'coop' : 'solo',
        wave: game.waves.current,
        waves: game.waves.total,
        stars,
      });
    },

    /** Copies what the template needs (throttled: Vue does not re-render 60 times per second). */
    sync(now = performance.now()) {
      const g = this.engine.game;
      if (!g) return;
      this.engine.lastSync = now;
      const h = this.hud;
      h.lives = g.lives;
      h.players = g.players.map((p) => ({ id: p.id, gold: p.gold }));
      h.wave = g.waves.current;
      h.total = g.waves.total;
      h.state = g.state;
      h.canStart = g.canStartWave;
      h.countdown = g.countdown === null ? 0 : Math.ceil(g.countdown);
      h.bonus = g.earlyBonus;
      h.ratio = g.countdown === null ? 1 : Math.max(0, Math.min(1, g.countdown / Game.WAVE_GAP));
      h.done = !g.waves.hasMoreWaves;
      this.tick++;
      if (!g.isOver) services.audio?.intensity(g.enemies.some((e) => e.boss) ? 3 : g.state === 'running' ? 2 : 1);
      const tut = this.engine.tutorial;
      if (tut && !this.end) {
        const step = tut.current({
          game: g,
          cellSelected: Boolean(this.selectedCell),
          selected: this.selectedCell,
          selectedTower: this.selectedTower,
          armedType: this.armedType,
          speed: this.speed,
          aiming: this.aiming,
        });
        this.coachText = step ? this.coachMessage(step) : '';
        this.coachNext = Boolean(step && step.next);
        this.coachCell = step && step.cell ? { col: step.cell[0], row: step.cell[1] } : null;
        this.placeSpotlight(step && step.target);
        for (const id of tut.finished.splice(0)) services.saves.markSeen('tutorials', id);
      }
    },

    coachMessage(step) {
      // Touch screens have their own wording where the controls differ (flag, tray): `<key>Touch`.
      const say = (key, params) => {
        const touch = this.touchLayout ? this.$t(key + 'Touch', params) : null;
        return touch && touch !== key + 'Touch' ? touch : this.$t(key, params);
      };
      if (step.raw) return say(step.key);
      const p = { ...step.params };
      if (p.type) p.tower = this.$t('towers.' + p.type + '.name');
      if (p.type) p.desc = this.$t('towers.' + p.type + '.desc');
      if (p.power) {
        p.desc = this.$t('powers.' + p.power + '.desc');
        p.power = this.$t('powers.' + p.power + '.name');
      }
      return say('tutorial.' + step.key, p);
    },

    dismissCoach() {
      this.engine.tutorial?.dismiss();
      this.sync();
    },

    /** "Next" on a training explanation. */
    ackCoach() {
      this.engine.tutorial?.ack?.();
      this.sync();
    },

    /** Golden ring around the interface element the coach talks about. */
    placeSpotlight(target) {
      const el = target ? document.querySelector(`[data-tutorial="${target}"]`) : null;
      if (!el || !el.offsetParent) {
        this.spot = null;
        this.spotTarget = null;
        return;
      }
      const r = el.getBoundingClientRect();
      // Larger screens: a long shop scrolls in its column, bring the item in once.
      // (Phones never scroll: everything is already on screen.)
      if (target !== this.spotTarget) {
        this.spotTarget = target;
        const view = el.closest('.sidebar')?.getBoundingClientRect() ?? { top: 0, bottom: window.innerHeight };
        if (!this.touchLayout && (r.top < view.top || r.bottom > view.bottom))
          el.scrollIntoView({ block: 'center', behavior: services.motion.reduced ? 'auto' : 'smooth' });
      }
      const pad = 6;
      this.spot = {
        left: `${r.left - pad}px`,
        top: `${r.top - pad}px`,
        width: `${r.width + pad * 2}px`,
        height: `${r.height + pad * 2}px`,
      };
    },

    autosave() {
      const g = this.engine.game;
      // Training games are short and never saved (the campaign save stays untouched).
      if (!g || g.isOver || this.training) return;
      if (g.state === 'prepare' && g.towers.length === 0) return;
      services.saves.saveGame({ ...g.serialize(), track: this.coop ? 'coop' : 'solo' });
    },

    playerName(id) {
      const n = services.saves.settings.names[id - 1];
      return n || this.$t('coop.player', { n: id });
    },

    // ------------------------------------------------------------- input
    owner() {
      return this.coop ? this.activePlayer : 1;
    },

    setActivePlayer(p) {
      this.activePlayer = p;
      this.armedType = null;
      this.selectedTowerId = null;
    },

    onPointerDown(evt) {
      if (this.end || this.paused) return;
      const r = this.engine.renderer;
      if (this.aiming) {
        this.castAimed(r.worldFromEvent(evt), this.owner());
        return;
      }
      this.handleCell(r.cellFromEvent(evt), this.owner());
    },

    onPointerMove(evt) {
      const r = this.engine.renderer;
      if (this.aiming) this.aimPoint = r.worldFromEvent(evt);
      if (evt.pointerType !== 'mouse') return;
      this.hover = r.cellFromEvent(evt);
    },

    handleCell({ col, row }, owner) {
      const game = this.engine.game;
      if (!game.map.inBounds(col, row)) return;
      const tower = game.map.towerAt(col, row);
      if (tower) {
        if (this.coop && tower.owner !== owner) this.setActivePlayer(tower.owner);
        this.selectedTowerId = tower.id;
        this.selectedCell = { col, row };
        this.armedType = null;
        this.sync();
        return;
      }
      const same = this.selectedCell && this.selectedCell.col === col && this.selectedCell.row === row;
      this.selectedTowerId = null;
      this.radialHover = null;
      this.trayPick = null;
      this.waveCard = false;
      // Tapping the open tile again closes its build menu.
      this.selectedCell = same && !this.armedType ? null : { col, row };
      if (this.armedType && game.map.isBuildable(col, row)) this.build(this.armedType, owner);
      this.sync();
    },

    /** Keys on the focused board (solo, and player 2 in cooperation). */
    onKeyDown(evt) {
      if (this.coop) return; // cooperation keys are global (see onGlobalKey)
      const game = this.engine.game;
      if (!game || this.end) return;
      const cell = this.selectedCell || { col: Math.floor(game.map.cols / 2), row: Math.floor(game.map.rows / 2) };
      const name = keyName(evt);
      const dir = this.arrow(name);
      if (dir) {
        evt.preventDefault();
        const col = Math.min(game.map.cols - 1, Math.max(0, cell.col + dir[0]));
        const row = Math.min(game.map.rows - 1, Math.max(0, cell.row + dir[1]));
        const tower = game.map.towerAt(col, row);
        this.selectedCell = { col, row };
        this.selectedTowerId = tower ? tower.id : null;
        if (this.aiming) this.aimPoint = { x: col + 0.5, y: row + 0.5 };
        this.sync();
        return;
      }
      const key = name.toLowerCase();
      const ti = towerKeyIndex(evt);
      if (ti >= 0 && this.shopItems[ti]) {
        evt.preventDefault();
        this.selectedCell = cell;
        this.pickTower(this.shopItems[ti].type);
      } else if (name === 'Enter') {
        evt.preventDefault();
        if (this.aiming) this.castAimed({ x: cell.col + 0.5, y: cell.row + 0.5 }, 1);
        else this.handleCell(cell, 1);
      } else if (key === 'u' && this.selectedTower) {
        this.upgrade();
      } else if (key === 's' && this.selectedTower) {
        this.sell();
      }
    },

    /** Keys anywhere: wave, pause, powers (and player 2 in cooperation). */
    onGlobalKey(evt) {
      const game = this.engine.game;
      if (!game || this.$store.story || evt.target?.tagName === 'INPUT' || evt.target?.tagName === 'SELECT') return;
      const name = keyName(evt);
      const key = name.toLowerCase();
      // Escape belongs to the browser and the portals (it leaves fullscreen): never used here.
      // Backspace cancels an aim or a selection (in co-op it is player 2's sell key).
      if (name === 'Backspace' && !this.coop) {
        evt.preventDefault();
        this.cancelOnBoard();
        return;
      }
      if (this.end) return;
      if (key === 'p') {
        this.togglePause();
        return;
      }
      if (
        name === ' ' &&
        (document.activeElement === this.$refs.canvas || document.activeElement === document.body || this.coop)
      ) {
        evt.preventDefault();
        this.startWave();
        return;
      }
      const pi = POWER_KEYS.indexOf(key);
      if (pi >= 0 && game.powers.powers[pi]) {
        evt.preventDefault();
        const owner = this.coop ? 2 : 1;
        const id = game.powers.powers[pi].id;
        if (this.coop && game.powers.powers[pi].targeted)
          this.castAt(id, { x: this.p2.col + 0.5, y: this.p2.row + 0.5 }, 2);
        else this.onPower(id, owner);
        return;
      }
      if (!this.coop) return;
      // Player 2: keyboard cursor.
      const dir = this.arrow(name);
      if (dir) {
        evt.preventDefault();
        this.p2 = {
          col: Math.min(game.map.cols - 1, Math.max(0, this.p2.col + dir[0])),
          row: Math.min(game.map.rows - 1, Math.max(0, this.p2.row + dir[1])),
        };
        this.sync();
        return;
      }
      const ti = towerKeyIndex(evt);
      const allowed = TowerFactory.catalogue().filter((c) => game.isTowerAllowed(c.type));
      if (ti >= 0 && allowed[ti]) {
        evt.preventDefault();
        const type = allowed[ti].type;
        if (!game.canAfford(type, 2))
          this.$actions.toast(this.$t('toast.noGoldP', { name: this.playerName(2) }), 'warn');
        else game.buildTower(type, this.p2.col, this.p2.row, 2);
        this.sync();
        return;
      }
      const t = game.map.towerAt(this.p2.col, this.p2.row);
      if (t && t.owner === 2 && key === 'u') game.upgradeTower(t, 2);
      else if (t && t.owner === 2 && (name === 'Backspace' || name === 'Delete')) game.sellTower(t, 2);
      this.sync();
    },

    /** Grid direction of an arrow key, or null. */
    arrow(key) {
      const d = arrowStep(key);
      if (!d) return null;
      // Arrow keys follow what is on screen, even when the board is rotated.
      if (this.engine.renderer?.rotated) return [d[1], -d[0]];
      return d;
    },

    /** Right-click on the map, or Backspace: drops the power being aimed, else the selection. */
    cancelOnBoard() {
      if (this.aiming) this.aiming = null;
      else if (this.selectedCell || this.armedType) this.clearSelection();
    },

    clearSelection() {
      this.radialHover = null;
      this.selectedCell = null;
      this.selectedTowerId = null;
      this.armedType = null;
      this.trayPick = null;
      this.waveCard = false;
      this.upgradePreview = false;
      this.aiming = null;
    },

    /** Touch tray: the card of a tower the player cannot afford shakes. */
    shakeTray(type) {
      this.trayShake = type;
      this.trayShakeK++;
      clearTimeout(this._shakeTimer);
      this._shakeTimer = setTimeout(() => (this.trayShake = null), 420);
    },

    // ------------------------------------------------------------- actions
    pickTower(type) {
      const game = this.engine.game;
      const owner = this.owner();
      const c = this.selectedCell;
      if (!game.canAfford(type, owner)) {
        this.$actions.toast(this.$t('toast.noGold'), 'warn');
        services.audio?.sfx('error');
        if (this.tray) this.shakeTray(type);
        return;
      }
      if (this.tray) {
        // Touch tray: a first tap shows the tower's range on its tile, a second one builds it.
        if (this.trayPick !== type) {
          this.trayPick = type;
          services.haptics?.pulse(6);
          return;
        }
        this.build(type, owner);
        return;
      }
      if (c && game.map.isBuildable(c.col, c.row)) this.build(type, owner);
      else this.armedType = this.armedType === type ? null : type;
    },

    build(type, owner) {
      const game = this.engine.game;
      const c = this.selectedCell;
      const tower = game.buildTower(type, c.col, c.row, owner);
      if (!tower) return;
      // Keep the tower armed while the player can afford another one (fast building).
      if (!game.canAfford(type, owner)) this.armedType = null;
      this.selectedCell = null;
      this.trayPick = null;
      this.sync();
    },

    upgrade() {
      const t = this.selectedTower;
      if (t && this.engine.game.upgradeTower(t, t.owner)) this.sync();
    },

    sell() {
      const t = this.selectedTower;
      if (t && this.engine.game.sellTower(t, t.owner)) {
        this.clearSelection();
        this.sync();
      }
    },

    setTargeting(id) {
      if (this.selectedTower) this.selectedTower.setTargeting(id);
      this.sync();
    },

    startWave() {
      if (this.paused) this.togglePause();
      if (this.engine.game.startWave()) this.sync();
    },

    onPower(id, owner = this.owner()) {
      const game = this.engine.game;
      const p = game.powers.get(id);
      if (!p || this.paused || this.end) return;
      // A power that cannot be used yet says why (the button stays tappable).
      if (game.state !== 'running') {
        this.$actions.toast(this.$t('powers.onlyDuringWave'));
        return;
      }
      if (!p.isReady) {
        const s = Math.ceil(p.remaining);
        this.$actions.toast(this.$t(p.state === 'active' ? 'powers.active' : 'powers.cooldown', { s }));
        return;
      }
      if (p.targeted) {
        this.aiming = this.aiming === id ? null : id;
        this.armedType = null;
        this.selectedTowerId = null;
        this.trayPick = null;
        this.aimPoint = this.selectedCell ? { x: this.selectedCell.col + 0.5, y: this.selectedCell.row + 0.5 } : null;
        // Touch screens show a chip with a cancel button on the map instead of a toast.
        if (this.touchLayout) this.selectedCell = null;
        else if (this.aiming) this.$actions.toast(this.$t('powers.aimHelp'));
        return;
      }
      if (game.activatePower(id, null, owner)) this.sync();
    },

    castAimed(point, owner) {
      const id = this.aiming;
      this.aiming = null;
      this.castAt(id, point, owner);
    },

    castAt(id, point, owner) {
      if (this.engine.game.activatePower(id, point, owner)) this.sync();
    },

    togglePause() {
      if (this.end) return;
      this.paused = !this.paused;
      this.engine.game.paused = this.paused;
      if (this.paused) services.ads?.gameplayStop();
      else {
        services.ads?.gameplayStart();
        this.$refs.canvas?.focus({ preventScroll: true });
      }
    },

    cycleSpeed() {
      this.speed = SPEEDS[(SPEEDS.indexOf(this.speed) + 1) % SPEEDS.length];
      this.engine.loop.timeScale = this.speed;
    },

    async revive() {
      const ticket = await services.ads?.rewarded('revive');
      if (!RewardTicket.redeem(ticket, 'revive')) return;
      if (this.engine.game.revive(5)) {
        this.end = null;
        services.ads?.levelRevived();
        services.ads?.gameplayStart();
        services.audio?.music('battle', { chapter: this.level.chapter });
      }
    },

    async doubleCrowns() {
      const ticket = await services.ads?.rewarded('double-crowns');
      if (!RewardTicket.redeem(ticket, 'double-crowns') || !this.end) return;
      services.saves.addBonusCrowns(this.end.crowns.total);
      this.end = { ...this.end, crowns: { ...this.end.crowns, total: this.end.crowns.total * 2 }, canDouble: false };
    },

    saveAndQuit() {
      const g = this.engine.game;
      services.saves.saveGame({ ...g.serialize(), track: this.coop ? 'coop' : 'solo' });
      this.$actions.toast(this.$t('toast.saved'), 'success');
      this.$actions.openCampaign(this.coop ? 'coop' : 'solo');
    },

    quit() {
      if (this.training) this.$actions.go('learn');
      else this.$actions.openCampaign(this.coop ? 'coop' : 'solo');
    },

    async restart() {
      if (this.training) return this.$actions.startTraining(this.training);
      await this.$actions.betweenLevels();
      this.$actions.startLevel(this.levelNumber, { track: this.coop ? 'coop' : 'solo' });
    },

    async nextLevel() {
      if (this.training) {
        if (this.end && this.end.nextLesson) this.$actions.startTraining(this.end.nextLesson);
        else this.$actions.openCampaign('solo');
        return;
      }
      await this.$actions.betweenLevels();
      const track = this.coop ? 'coop' : 'solo';
      this.$actions.openCampaign(track);
      this.$store.chapter = Math.min(10, Math.floor(this.levelNumber / 10) + 1);
      this.$actions.openBriefing(Math.min(LevelCatalog.count, this.levelNumber + 1));
    },

    async toLevels() {
      if (this.training) return this.$actions.go('learn');
      await this.$actions.betweenLevels();
      this.$actions.openCampaign(this.coop ? 'coop' : 'solo');
    },
  },
};
</script>
