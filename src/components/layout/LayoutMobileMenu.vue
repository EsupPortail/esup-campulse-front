<script lang="ts" setup>
import LayoutHeaderNav from '@/components/layout/LayoutHeaderNav.vue'
import useUtil from '@/composables/useUtil'

const {openMenu} = useUtil()
</script>

<template>
  <div class="mobile-menu">
    <div
      :class="`flex-row-right mobile-nav-bar ${openMenu ? '' : 'box-shadow'}`"
    >
      <QBtn
        :icon-right="openMenu ? 'bi-x' : 'bi-list'"
        label="Menu"
        outline
        @click="openMenu = !openMenu"
      />
    </div>
    <div
      :class="openMenu ? 'open-menu box-shadow' : 'close-menu'"
    >
      <LayoutHeaderNav device="mobile"/>
    </div>
  </div>
</template>

<style scoped>
.mobile-menu {
  display: none;
}

@media screen and (max-width: 910px) {
  .mobile-menu {
    display: block;
  }

  .mobile-nav-bar {
    background-color: #fff;
    width: var(--full-size);
    position: fixed;
    padding: 0.5rem;
    bottom: 0;
    height: 5rem;
    z-index: 9999999;
    color: var(--text-color-1);
  }

  .box-shadow {
    box-shadow: 0px -1px 5px 2px rgba(225, 225, 225, 0.54);
    -webkit-box-shadow: 0px -1px 5px 2px rgba(225, 225, 225, 0.54);
    -moz-box-shadow: 0px -1px 5px 2px rgba(225, 225, 225, 0.54);
    transition: box-shadow 0.2s ease-out;
  }

  .mobile-menu > div + div {
    position: fixed;
    background-color: var(--background-color-2);
    width: var(--full-size);
    color: var(--text-color-1);
    padding: 1rem;
    transition: all 0.2s ease-out;
    bottom: 5rem;
  }

  .close-menu {
    visibility: hidden;
  }

  .open-menu {
    visibility: visible;
    z-index: 10;
  }
}
</style>
