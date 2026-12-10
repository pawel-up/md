<script setup lang="ts">
import { ref } from 'vue';
import '../../src/components/switch/ui-switch.js';
import '../../src/components/button/ui-button.js';
import { cancel as cancelIcon, info as infoIcon } from '../../src/components/icons/Icons.js';

const formValues = ref<string | undefined>();

const _changeHandler = (e: Event): void => {
  const button = e.target as any;
  console.log(`Log: ${button.value} switch was clicked.`);
};

const _submitHandler = (e: Event): void => {
  e.preventDefault();
  const form = e.target as HTMLFormElement;
  const values = Array.from(new FormData(form)) as any[][];

  const serialized = new URLSearchParams(values).toString();
  formValues.value = serialized;
};
</script>

<template>
  <div>
    <section class="demo-section">
      <h2 class="title-large">Sizes</h2>
      <div class="demo-row grid-4">
        <ui-switch size="s" @change="_changeHandler" name="switch" value="s-unchecked" aria-labelledby="assu"></ui-switch>
        <ui-switch
          size="s"
          checked
          onIcon
          @change="_changeHandler"
          name="switch"
          value="s-checked"
          aria-labelledby="assc"
        ></ui-switch>
        <ui-switch size="xs" @change="_changeHandler" name="switch" value="xs-unchecked" aria-labelledby="asxsu"></ui-switch>
        <ui-switch
          size="xs"
          checked
          onIcon
          @change="_changeHandler"
          name="switch"
          value="xs-checked"
          aria-labelledby="asxsc"
        ></ui-switch>

        <p class="label-large" id="assu">Small (default)</p>
        <p class="label-large" id="assc">Small checked + icon</p>
        <p class="label-large" id="asxsu">Extra small (32px)</p>
        <p class="label-large" id="asxsc">Extra small checked + icon</p>
      </div>
    </section>

    <section class="demo-section">
      <h2 class="title-large">XS size comparison</h2>
      <div class="comparison-row">
        <ui-button color="filled" size="xs">XS Button</ui-button>
        <ui-switch size="xs" @change="_changeHandler" name="switch" value="xs-compare" aria-label="XS switch"></ui-switch>
        <ui-switch
          size="xs"
          checked
          onIcon
          @change="_changeHandler"
          name="switch"
          value="xs-compare-checked"
          aria-label="XS switch checked"
        ></ui-switch>
        <ui-button color="outlined" size="xs">XS Outlined</ui-button>
      </div>
    </section>

    <section class="demo-section">
      <h2 class="title-large">States</h2>
      <div class="demo-row grid-3">
        <ui-switch @change="_changeHandler" name="switch" value="unchecked" aria-labelledby="acu"></ui-switch>
        <ui-switch
          checked="true"
          @change="_changeHandler"
          name="switch"
          value="Checked"
          aria-labelledby="acc"
        ></ui-switch>
        <ui-switch
          disabled="true"
          @change="_changeHandler"
          name="switch"
          value="disabled"
          aria-labelledby="acd"
        ></ui-switch>

        <p class="label-large" id="acu">Unchecked</p>
        <p class="label-large" id="acc">Checked</p>
        <p class="label-large" id="acd">Disabled</p>
      </div>
    </section>

    <section class="demo-section">
      <h2 class="title-large">Disabled state</h2>
      <div class="demo-row grid-2">
        <ui-switch
          disabled="true"
          @change="_changeHandler"
          name="checkbox"
          value="disabled, unchecked"
          aria-labelledby="acdu"
        ></ui-switch>
        <ui-switch
          disabled="true"
          checked="true"
          @change="_changeHandler"
          name="checkbox"
          value="disabled, checked"
          aria-labelledby="acdc"
        ></ui-switch>
        <p class="label-large" id="acdu">Unchecked</p>
        <p class="label-large" id="acdc">Checked</p>
      </div>
    </section>

    <section class="demo-section">
      <h2 class="title-large">Icons</h2>
      <div class="demo-row grid-4">
        <ui-switch
          onIcon="true"
          checked="true"
          @change="_changeHandler"
          name="checkbox"
          value="on-icon only"
          aria-labelledby="asoni"
        ></ui-switch>
        <ui-switch
          offIcon="true"
          @change="_changeHandler"
          name="checkbox"
          value="off-icon only"
          aria-labelledby="asoffi"
        ></ui-switch>
        <ui-switch
          onIcon="true"
          offIcon="true"
          @change="_changeHandler"
          name="checkbox"
          value="all icons"
          aria-labelledby="asi"
        ></ui-switch>
        <ui-switch
          onIcon="true"
          offIcon="true"
          .onIconInstance="infoIcon"
          .offIconInstance="cancelIcon"
          @change="_changeHandler"
          name="checkbox"
          value="custom icons"
          aria-labelledby="asci"
        ></ui-switch>
        <p class="label-large" id="asoni">On icon only</p>
        <p class="label-large" id="asoffi">Off icon only</p>
        <p class="label-large" id="asi">Both icons</p>
        <p class="label-large" id="asci">Custom icons</p>
      </div>
    </section>

    <section class="demo-section">
      <h2 class="title-large">A switch in a form</h2>
      <form method="get" action="#" @submit="_submitHandler">
        <ui-switch name="switch" aria-labelledby="switch" id="switchCheckbox"></ui-switch>
        <label class="label-medium" id="switch" for="switchCheckbox">Newsletter</label>

        <ui-button color="filled" name="submit" value="on" type="submit">Submit</ui-button>
      </form>

      <output v-if="formValues">
        <code><pre>{{ formValues }}</pre></code>
      </output>
    </section>
  </div>
</template>

<style scoped>
.comparison-row {
  display: flex;
  align-items: center;
  gap: 16px;
}
</style>
