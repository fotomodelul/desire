

import { defineConfig } from 'astro/config';
import type { AstroIntegration } from 'astro';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

const standaloneBuild = process.env.DESIRENET_STANDALONE_BUILD === '1';

const separateViteCaches: AstroIntegration = {
  name: 'desirenet-vite-caches',
  hooks: {
    'astro:config:setup': ({ command, updateConfig }) => {
      const mode = standaloneBuild ? 'standalone' : command;
      updateConfig({
        vite: {
          cacheDir: `node_modules/.vite-desirenet-${mode}`,
          server: {
            allowedHosts: ['126509711a.draftbit.page'],
            strictPort: true,
            watch: { ignored: ['**/.draftbit/static-build/**'] }
          },
          optimizeDeps: {
            include: []



          }
        }
      });
    }
  }
};

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  output: 'static',
  // Astro 7 defaults compressHTML to 'jsx', which removes whitespace and
  // line breaks *around* elements — so two inline elements on separate
  // lines (standard Prettier output) lose the space between them. 'true'
  // is the pre-7 lossless-rendering behavior.
  compressHTML: true,
  integrations: [separateViteCaches, ...(standaloneBuild ? [] : []), react(), sitemap()],
  vite: {
    plugins: [...(standaloneBuild ? [] : []), tailwindcss()],
    server: {
      allowedHosts: ['126509711a.draftbit.page'],
      strictPort: true,
      watch: { ignored: ['**/.draftbit/static-build/**'] }
    },
    optimizeDeps: {
      include: []
    }
  }
});
