import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'proxy-nonprofit-options',
        configureServer(server) {
          server.middlewares.use('/nonprofit-applications', (req, res, next) => {
            if (req.method !== 'OPTIONS') {
              next();
              return;
            }
            const suffix = req.url && req.url !== '/' ? req.url : '';
            void fetch(`https://solvex-kinetic-120-clone.onrender.com/public/nonprofit-applications${suffix}`, {
              method: 'OPTIONS',
              headers: { Origin: 'https://uarefake.com' },
            }).then((upstream) => {
              res.statusCode = upstream.status;
              res.setHeader('x-nonprofit-probe', 'kinetic');
              res.end();
            }).catch(() => {
              res.statusCode = 502;
              res.end();
            });
          });
        },
      },
      {
        // Render static hosting needs a real file for each public document.
        // Explicit .html files work without dashboard rewrite rules.
        name: 'public-direct-pages',
        apply: 'build',
        enforce: 'post',
        writeBundle() {
          const distDir = path.resolve(__dirname, 'dist');
          const indexPath = path.join(distDir, 'index.html');
          if (!fs.existsSync(indexPath)) throw new Error('Public build did not produce index.html');
          const index = fs.readFileSync(indexPath, 'utf8');
          const initialRoot = /<div id="root">[\s\S]*?<\/main>\s*<\/div>/;
          if (!initialRoot.test(index)) throw new Error('Unexpected public document structure');
          const pages: Record<string, string> = {
            privacy: 'Privacy Policy',
            terms: 'Terms of Service',
            refund: 'Refund Policy',
            license: 'License',
            store: 'Marketplace',
            product: 'Marketplace product',
          };
          for (const [name, title] of Object.entries(pages)) {
            const fallback = name === 'store'
              ? '<a href="/#marketplace">Open the SOLVEX marketplace</a>'
              : '<a href="/#' + (name === 'product' ? 'marketplace' : name) + '">Open SOLVEX</a>';
            const html = (index.replace(initialRoot,
              '<div id="root"><main style="padding:3rem 1.25rem;font-family:system-ui,sans-serif"><h1>' +
              title + '</h1><p>' + fallback + '</p></main></div>'))
              .replace(/<title>.*?<\/title>/, '<title>' + title + ' — SOLVEX</title>')
              .replace(/<link rel="preload" as="image"[^>]*>/, '')
              .replace('<link rel="canonical" href="https://uarefake.com/" />',
                '<link rel="canonical" href="https://uarefake.com/' + name + '" />');
            fs.writeFileSync(path.join(distDir, name + '.html'), html);
            if (name !== 'product') {
              fs.mkdirSync(path.join(distDir, name), { recursive: true });
              fs.writeFileSync(path.join(distDir, name, 'index.html'), html);
            }
          }
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
      cors: false,
      // Local preview cannot call the public Daisy voice or nonprofit APIs because
      // localhost is not an allowed origin. The dev server forwards those requests
      // and sets the production origin Full-Build already allows. Production builds
      // call the Kinetic endpoints directly from uarefake.com.
      proxy: {
        '/daisy-voice': {
          target: 'https://solvex-kinetic-120-clone.onrender.com',
          changeOrigin: true,
          rewrite: (proxyPath) => proxyPath.replace(/^\/daisy-voice/, '/api/daisy/voice'),
          configure(proxy) {
            proxy.on('proxyReq', (proxyReq) => {
              proxyReq.setHeader('Origin', 'https://uarefake.com');
            });
          },
        },
        '/nonprofit-applications': {
          target: 'https://solvex-kinetic-120-clone.onrender.com',
          changeOrigin: true,
          rewrite: (proxyPath) =>
            proxyPath.replace(/^\/nonprofit-applications/, '/public/nonprofit-applications'),
          configure(proxy) {
            proxy.on('proxyReq', (proxyReq) => {
              proxyReq.setHeader('Origin', 'https://uarefake.com');
            });
          },
        },
      },
    },
  };
});
