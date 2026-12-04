<script lang="ts" setup>
import DOMPurify from 'dompurify'

const props = defineProps<{
  title?: string,
  text?: string,
  img: string,
  copyright?: string
}>()
</script>

<template>
  <div class="image-text-section">
    <div class="container">
      <figure>
        <img
          :src="img"
          alt=""
        />
        <figcaption v-if="copyright">{{ copyright }}</figcaption>
      </figure>
      <div>
        <h2 v-html="DOMPurify.sanitize(props?.title)"></h2>
        <p v-html="DOMPurify.sanitize(props?.text)"></p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.image-text-section {
  padding: 3rem 1rem;
  margin: 2rem 0;

  .container {
    display: flex;
    gap: 3rem;

    img {
      height: 15rem;
    }
  }
}

@media screen and (max-width: 910px) {
  .container {
    flex-wrap: wrap;
  }
}

/* Changing the page's position to fit with the Accessibility Requirement */
@media screen and (min-width: 320px) {
  .container {
    display: flex;
    flex-direction: column;
  }
}

@media screen and (min-width: 430px) {
  .container {
    display: flex;
    flex-direction: row;
  }
}
</style>
