import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';

// Copy root 111.webp into dist/ on build and serve it in dev
function copyRootEasterEgg(): Plugin {
  const filename = '111.webp';
  return {
    name: 'copy-root-easter-egg',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === `/${filename}`) {
          const rootFile = path.resolve(__dirname, filename);
          if (fs.existsSync(rootFile)) {
            res.setHeader('Content-Type', 'image/webp');
            fs.createReadStream(rootFile).pipe(res);
            return;
          }
        }
        next();
      });
    },
    closeBundle() {
      const rootFile = path.resolve(__dirname, filename);
      const distFile = path.resolve(__dirname, 'dist', filename);
      if (fs.existsSync(rootFile)) {
        fs.copyFileSync(rootFile, distFile);
      }
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), copyRootEasterEgg()],
  base: './', // Essential for GitHub Pages deployment
  server: {
    port: 3000,
    open: true,
  },
});
