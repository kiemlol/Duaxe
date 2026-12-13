import { defineConfig } from 'vite'
// Only emit the compressed, versioned pack. The Blender originals are build inputs.
export default defineConfig({ base: './', publicDir: false })
