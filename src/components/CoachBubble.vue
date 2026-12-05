<template>
  <div class="coach" role="note" aria-live="polite">
    <PixelPortrait id="gontran" height="3.4rem" decorative />
    <div class="coach-body">
      <p class="coach-name">{{ $t('characters.gontran.name') }}</p>
      <p class="coach-text">{{ text }}</p>
      <button v-if="next" ref="next" type="button" class="btn btn-primary btn-sm coach-next" @click="$emit('next')">
        {{ $t('training.next') }}
      </button>
    </div>
    <button
      type="button"
      class="btn-close btn-close--sm"
      :aria-label="$t('tutorial.dismiss')"
      @click="$emit('dismiss')"
    >
      <AppIcon name="close" />
    </button>
  </div>
</template>

<script>
/**
 * @file Gontran's tutorial bubble, shown above the board.
 */
import AppIcon from './AppIcon.vue';
import PixelPortrait from './PixelPortrait.vue';

export default {
  name: 'CoachBubble',
  components: { AppIcon, PixelPortrait },
  props: {
    text: { type: String, required: true },
    /** Shows a "Next" button (explanation steps of the training). */
    next: { type: Boolean, default: false },
  },
  emits: ['dismiss', 'next'],
};
</script>
