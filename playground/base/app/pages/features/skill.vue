<script setup lang="ts">
import { LazySkillText } from '#components'
import skillText from '../../components/SkillText.vue?raw&highlight'
import source from './skill.vue?raw&highlight'

/** The same lines as in the README of the package. */
const LINES = `Before you add or change a modal, panel, popover, menu, tooltip, banner or toast,
read \`node_modules/vue-hoverboard/skills/vue-hoverboard/SKILL.md\`.`

const skill = defineSurface(LazySkillText, {
  presentation: 'panel',
  presentationProps: { title: 'SKILL.md', position: { base: 'bottom', lg: 'right' }, size: 'lg' }
})
const { result, show } = useResult()
</script>

<template>
  <ExamplePage title="AI Skill" :result :sources="{ 'skill.vue': source, 'SkillText.vue': skillText }">
    <p>
      The package brings a skill for an agent that writes the code of your app: what is different from other dialog libraries, which window
      to copy, and what to check at the end. It belongs to the version that you have.
    </p>
    <p>
      An agent may not look into <code>node_modules</code> by itself. These lines in the <code>AGENTS.md</code> or <code>CLAUDE.md</code> of
      your app show it the way:
    </p>
    <pre class="border border-line rounded-lg bg-page p-4 text-[13px] text-strong leading-relaxed font-mono whitespace-pre-wrap">{{ LINES }}</pre>
    <button class="button-main" @click="show(skill.open({ lines: LINES }))">
      Read the skill
    </button>
    <p>
      The <a class="link" href="https://github.com/AndrewBogdanovTSS/vue-hoverboard#for-agents">README</a> has two more ways: a link in
      <code>.claude/skills</code> for Claude Code, and TanStack Intent for an app with skills from more than one package.
    </p>
  </ExamplePage>
</template>
