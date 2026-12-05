<template>
  <section class="settings" aria-labelledby="settings-title">
    <ScreenHeader :title="$t('settings.title')" />

    <div class="settings-grid">
      <section class="card settings-card">
        <h2 class="section-title">{{ $t('settings.sound') }}</h2>
        <label class="field">
          <span>{{ $t('settings.music') }} · {{ Math.round(s.music * 100) }} %</span>
          <input
            id="set-music"
            type="range"
            min="0"
            max="100"
            step="5"
            :value="Math.round(s.music * 100)"
            @input="setVolume('music', $event)"
          />
        </label>
        <label class="field">
          <span>{{ $t('settings.sfx') }} · {{ Math.round(s.sfx * 100) }} %</span>
          <input
            id="set-sfx"
            type="range"
            min="0"
            max="100"
            step="5"
            :value="Math.round(s.sfx * 100)"
            @input="setVolume('sfx', $event)"
            @change="test"
          />
        </label>
        <label v-if="canVibrate" class="toggle">
          <input
            id="set-haptics"
            type="checkbox"
            :checked="s.haptics"
            @change="set('haptics', $event.target.checked)"
          />
          <span
            ><strong>{{ $t('settings.haptics') }}</strong
            ><small>{{ $t('settings.hapticsDesc') }}</small></span
          >
        </label>
      </section>

      <section class="card settings-card">
        <h2 class="section-title">{{ $t('settings.game') }}</h2>
        <label class="toggle">
          <input id="set-story" type="checkbox" :checked="s.story" @change="set('story', $event.target.checked)" />
          <span
            ><strong>{{ $t('settings.story') }}</strong
            ><small>{{ $t('settings.storyDesc') }}</small></span
          >
        </label>
        <label class="toggle">
          <input
            id="set-tutorials"
            type="checkbox"
            :checked="s.tutorials"
            @change="set('tutorials', $event.target.checked)"
          />
          <span
            ><strong>{{ $t('settings.tutorials') }}</strong
            ><small>{{ $t('settings.tutorialsDesc') }}</small></span
          >
        </label>
        <DifficultyPicker />
      </section>

      <section class="card settings-card">
        <h2 class="section-title">{{ $t('settings.display') }}</h2>
        <label class="toggle">
          <input id="set-gore" type="checkbox" :checked="s.gore" @change="set('gore', $event.target.checked)" />
          <span
            ><strong>{{ $t('settings.gore') }}</strong
            ><small>{{ $t('settings.goreDesc') }}</small></span
          >
        </label>
        <label class="toggle">
          <input
            id="set-particles"
            type="checkbox"
            :checked="s.particles"
            @change="set('particles', $event.target.checked)"
          />
          <span
            ><strong>{{ $t('settings.particles') }}</strong
            ><small>{{ $t('settings.particlesDesc') }}</small></span
          >
        </label>
        <label class="toggle">
          <input
            id="set-motion"
            type="checkbox"
            :checked="s.motion && !systemCalm"
            :disabled="systemCalm"
            @change="set('motion', $event.target.checked)"
          />
          <span
            ><strong>{{ $t('settings.motion') }}</strong
            ><small>{{ systemCalm ? $t('settings.motionSystem') : $t('settings.motionDesc') }}</small></span
          >
        </label>
      </section>

      <section class="card settings-card">
        <h2 class="section-title">{{ $t('settings.players') }}</h2>
        <label v-for="i in [0, 1]" :key="i" class="field">
          <span>{{ $t('coop.player', { n: i + 1 }) }}</span>
          <input
            :id="'set-name-' + i"
            type="text"
            :maxlength="nameLength"
            autocomplete="off"
            :value="s.names[i]"
            :placeholder="$t('coop.player', { n: i + 1 })"
            @change="setName(i, $event)"
          />
        </label>
      </section>

      <section class="card settings-card keyboard-only">
        <h2 class="section-title">{{ $t('settings.keys') }}</h2>
        <dl class="keys">
          <div v-for="k in keys" :key="k">
            <dt>{{ $t('settings.keyList.' + k + '.keys') }}</dt>
            <dd>{{ $t('settings.keyList.' + k + '.what') }}</dd>
          </div>
        </dl>
      </section>

      <section class="card settings-card settings-danger">
        <h2 class="section-title">{{ $t('settings.data') }}</h2>
        <p>{{ $t('settings.dataDesc') }}</p>
        <div v-if="confirmReset" class="reset-confirm" role="alertdialog" aria-labelledby="reset-text">
          <p id="reset-text">{{ $t('settings.resetConfirm') }}</p>
          <div class="reset-actions">
            <button ref="resetYes" type="button" class="btn btn-danger" @click="reset">
              {{ $t('settings.reset') }}
            </button>
            <button type="button" class="btn btn-secondary" @click="confirmReset = false">
              {{ $t('app.cancel') }}
            </button>
          </div>
        </div>
        <button v-else type="button" class="btn btn-ghost btn-danger-text" @click="askReset">
          {{ $t('settings.reset') }}
        </button>
      </section>
    </div>
  </section>
</template>

<script>
/**
 * @file Settings: sound, story and tutorials, player names, keys, reset.
 */
import ScreenHeader from './ScreenHeader.vue';
import DifficultyPicker from './DifficultyPicker.vue';
import { services } from '../services/index.js';
import { PERCENT, PLAYER_NAME, sliderValue, textValue } from './fields.js';

export default {
  name: 'SettingsScreen',
  components: { ScreenHeader, DifficultyPicker },
  data() {
    return {
      confirmReset: false,
      canVibrate: services.haptics.supported,
      // The system asks for less motion: the setting cannot turn it back on.
      systemCalm: services.motion.systemReduced,
      // The same limit as the settings' reader (TEXT_LIMITS): the field only helps the player.
      nameLength: PLAYER_NAME.maxLength,
      keys: ['build', 'move', 'select', 'upgrade', 'wave', 'powers', 'pause', 'cancel', 'p2'],
    };
  },
  computed: {
    s() {
      this.$store.progressTick;
      // A copy: the same object again would not refresh the screen (Vue 3.4+ only re-renders a
      // changed computed value), and the volume shown beside a slider stayed where it started.
      return { ...services.saves.settings };
    },
  },
  methods: {
    set(key, value) {
      services.saves.updateSettings({ [key]: value });
    },
    /** A volume slider, in whole percentages: a value that is not one changes nothing. */
    setVolume(key, event) {
      const percent = sliderValue(event, PERCENT);
      if (percent !== null) services.saves.updateSettings({ [key]: percent / 100 });
    },
    /** A player's name, cleaned; one that is too long (an edited page) leaves the saved name. */
    setName(i, event) {
      const name = textValue(event, PLAYER_NAME);
      if (name !== null) {
        const names = [...this.s.names];
        names[i] = name;
        services.saves.updateSettings({ names });
      }
      event.target.value = this.s.names[i];
    },
    test() {
      services.audio.unlock();
      services.audio.sfx('build');
    },
    askReset() {
      this.confirmReset = true;
      this.$nextTick(() => this.$refs.resetYes && this.$refs.resetYes.focus());
    },
    reset() {
      services.saves.resetAll();
      this.$store.savedGame = null;
      this.confirmReset = false;
      this.$actions.toast(this.$t('settings.resetDone'), 'success');
    },
  },
};
</script>
