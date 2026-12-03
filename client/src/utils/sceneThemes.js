// Adaptive Scene-to-App Theme System
// Each scene adapts the entire application's colors in both Light and Dark modes.

export const SCENE_PALETTES = {
  shrine: {
    key: 'shrine',
    name: 'Sunset Shrine',
    short: 'Shrine',
    url: '/themes/bg-shrine.jpg',
    light: {
      '--shell-bg': '#fff7ee',
      '--panel-bg': '#fffdf9',
      '--panel-glass': 'rgba(255, 253, 249, 0.88)',
      '--panel-alt': '#ffedd5',
      '--ink': '#2a160c',
      '--border-line': '#2a160c',
      '--text-main': '#2a160c',
      '--text-muted': '#7c5340',
      '--btn-primary-bg': '#fb923c',
      '--btn-primary-text': '#271003',
      '--btn-sec-bg': '#ffffff',
      '--btn-acc-bg': '#0f766e',
      '--btn-acc-text': '#ffffff',
      '--bubble-in': 'rgba(255, 253, 249, 0.95)',
      '--bubble-in-text': '#2a160c',
      '--bubble-out': '#fed7aa',
      '--bubble-out-text': '#2a160c',
      '--scrim-rgb': '255, 247, 238',
      '--chip-highlight': '#99f6e4',
    },
    dark: {
      '--shell-bg': '#0e151a',
      '--panel-bg': '#152028',
      '--panel-glass': 'rgba(21, 32, 40, 0.88)',
      '--panel-alt': '#1e2c36',
      '--ink': '#05080b',
      '--border-line': '#2e4452',
      '--text-main': '#f8fafc',
      '--text-muted': '#9eb7c4',
      '--btn-primary-bg': '#fb923c',
      '--btn-primary-text': '#271003',
      '--btn-sec-bg': '#1e2c36',
      '--btn-acc-bg': '#14b8a6',
      '--btn-acc-text': '#042f2e',
      '--bubble-in': 'rgba(21, 32, 40, 0.94)',
      '--bubble-in-text': '#f8fafc',
      '--bubble-out': '#c2410c',
      '--bubble-out-text': '#ffffff',
      '--scrim-rgb': '14, 21, 26',
      '--chip-highlight': '#5eead4',
    },
  },
  hollow: {
    key: 'hollow',
    name: 'Hollow Night',
    short: 'Hollow',
    url: '/themes/bg-hollow.jpg',
    light: {
      '--shell-bg': '#eef7ff',
      '--panel-bg': '#ffffff',
      '--panel-glass': 'rgba(255, 255, 255, 0.88)',
      '--panel-alt': '#e0f2fe',
      '--ink': '#0c1f3a',
      '--border-line': '#0c1f3a',
      '--text-main': '#0c1f3a',
      '--text-muted': '#476685',
      '--btn-primary-bg': '#38bdf8',
      '--btn-primary-text': '#082032',
      '--btn-sec-bg': '#ffffff',
      '--btn-acc-bg': '#1d4ed8',
      '--btn-acc-text': '#ffffff',
      '--bubble-in': 'rgba(255, 255, 255, 0.95)',
      '--bubble-in-text': '#0c1f3a',
      '--bubble-out': '#bae6fd',
      '--bubble-out-text': '#0c1f3a',
      '--scrim-rgb': '238, 247, 255',
      '--chip-highlight': '#a5f3fc',
    },
    dark: {
      '--shell-bg': '#050b16',
      '--panel-bg': '#0a1529',
      '--panel-glass': 'rgba(10, 21, 41, 0.88)',
      '--panel-alt': '#122240',
      '--ink': '#02050a',
      '--border-line': '#1e3a5f',
      '--text-main': '#f0f9ff',
      '--text-muted': '#93c5fd',
      '--btn-primary-bg': '#38bdf8',
      '--btn-primary-text': '#041424',
      '--btn-sec-bg': '#122240',
      '--btn-acc-bg': '#0284c7',
      '--btn-acc-text': '#ffffff',
      '--bubble-in': 'rgba(10, 21, 41, 0.94)',
      '--bubble-in-text': '#f0f9ff',
      '--bubble-out': '#0369a1',
      '--bubble-out-text': '#ffffff',
      '--scrim-rgb': '5, 11, 22',
      '--chip-highlight': '#67e8f9',
    },
  },
  campfire: {
    key: 'campfire',
    name: 'Campfire Night',
    short: 'Campfire',
    url: '/themes/bg-campfire.jpg',
    light: {
      '--shell-bg': '#f4f7ff',
      '--panel-bg': '#ffffff',
      '--panel-glass': 'rgba(255, 255, 255, 0.88)',
      '--panel-alt': '#fef3c7',
      '--ink': '#16203a',
      '--border-line': '#16203a',
      '--text-main': '#16203a',
      '--text-muted': '#556180',
      '--btn-primary-bg': '#f59e0b',
      '--btn-primary-text': '#231200',
      '--btn-sec-bg': '#ffffff',
      '--btn-acc-bg': '#2563eb',
      '--btn-acc-text': '#ffffff',
      '--bubble-in': 'rgba(255, 255, 255, 0.95)',
      '--bubble-in-text': '#16203a',
      '--bubble-out': '#fde68a',
      '--bubble-out-text': '#231200',
      '--scrim-rgb': '244, 247, 255',
      '--chip-highlight': '#fed7aa',
    },
    dark: {
      '--shell-bg': '#0b1224',
      '--panel-bg': '#121d38',
      '--panel-glass': 'rgba(18, 29, 56, 0.88)',
      '--panel-alt': '#1b2b52',
      '--ink': '#040710',
      '--border-line': '#2e4478',
      '--text-main': '#f8fafc',
      '--text-muted': '#a5b4fc',
      '--btn-primary-bg': '#fb923c',
      '--btn-primary-text': '#1f0c00',
      '--btn-sec-bg': '#1b2b52',
      '--btn-acc-bg': '#3b82f6',
      '--btn-acc-text': '#ffffff',
      '--bubble-in': 'rgba(18, 29, 56, 0.94)',
      '--bubble-in-text': '#f8fafc',
      '--bubble-out': '#d97706',
      '--bubble-out-text': '#ffffff',
      '--scrim-rgb': '11, 18, 36',
      '--chip-highlight': '#fde68a',
    },
  },
  subway: {
    key: 'subway',
    name: 'Subway Night',
    short: 'Subway',
    url: '/themes/bg-subway.jpg',
    light: {
      '--shell-bg': '#f2f5fa',
      '--panel-bg': '#ffffff',
      '--panel-glass': 'rgba(255, 255, 255, 0.88)',
      '--panel-alt': '#e2e8f0',
      '--ink': '#111827',
      '--border-line': '#111827',
      '--text-main': '#111827',
      '--text-muted': '#4b5563',
      '--btn-primary-bg': '#3b82f6',
      '--btn-primary-text': '#ffffff',
      '--btn-sec-bg': '#ffffff',
      '--btn-acc-bg': '#ef4444',
      '--btn-acc-text': '#ffffff',
      '--bubble-in': 'rgba(255, 255, 255, 0.95)',
      '--bubble-in-text': '#111827',
      '--bubble-out': '#dbeafe',
      '--bubble-out-text': '#1e3a8a',
      '--scrim-rgb': '242, 245, 250',
      '--chip-highlight': '#bfdbfe',
    },
    dark: {
      '--shell-bg': '#0d121d',
      '--panel-bg': '#151c2c',
      '--panel-glass': 'rgba(21, 28, 44, 0.88)',
      '--panel-alt': '#1e293b',
      '--ink': '#04060a',
      '--border-line': '#334155',
      '--text-main': '#f8fafc',
      '--text-muted': '#94a3b8',
      '--btn-primary-bg': '#60a5fa',
      '--btn-primary-text': '#081b38',
      '--btn-sec-bg': '#1e293b',
      '--btn-acc-bg': '#ef4444',
      '--btn-acc-text': '#ffffff',
      '--bubble-in': 'rgba(21, 28, 44, 0.94)',
      '--bubble-in-text': '#f8fafc',
      '--bubble-out': '#2563eb',
      '--bubble-out-text': '#ffffff',
      '--scrim-rgb': '13, 18, 29',
      '--chip-highlight': '#93c5fd',
    },
  },
  sunset: {
    key: 'sunset',
    name: 'Sunset Trail',
    short: 'Dusk',
    url: '/themes/bg-sunset.jpg',
    light: {
      '--shell-bg': '#fff5f3',
      '--panel-bg': '#fffdfb',
      '--panel-glass': 'rgba(255, 253, 251, 0.88)',
      '--panel-alt': '#ffe4e6',
      '--ink': '#261429',
      '--border-line': '#261429',
      '--text-main': '#261429',
      '--text-muted': '#70506b',
      '--btn-primary-bg': '#fb7185',
      '--btn-primary-text': '#2b0510',
      '--btn-sec-bg': '#ffffff',
      '--btn-acc-bg': '#6d28d9',
      '--btn-acc-text': '#ffffff',
      '--bubble-in': 'rgba(255, 253, 251, 0.95)',
      '--bubble-in-text': '#261429',
      '--bubble-out': '#fecdd3',
      '--bubble-out-text': '#2b0510',
      '--scrim-rgb': '255, 245, 243',
      '--chip-highlight': '#fed7aa',
    },
    dark: {
      '--shell-bg': '#160f24',
      '--panel-bg': '#201633',
      '--panel-glass': 'rgba(32, 22, 51, 0.88)',
      '--panel-alt': '#2c1f47',
      '--ink': '#08050f',
      '--border-line': '#4c3575',
      '--text-main': '#fdf4ff',
      '--text-muted': '#d8b4fe',
      '--btn-primary-bg': '#fb7185',
      '--btn-primary-text': '#2b0510',
      '--btn-sec-bg': '#2c1f47',
      '--btn-acc-bg': '#f97316',
      '--btn-acc-text': '#240b00',
      '--bubble-in': 'rgba(32, 22, 51, 0.94)',
      '--bubble-in-text': '#fdf4ff',
      '--bubble-out': '#be185d',
      '--bubble-out-text': '#ffffff',
      '--scrim-rgb': '22, 15, 36',
      '--chip-highlight': '#fda4af',
    },
  },
  meadow: {
    key: 'meadow',
    name: 'Sky Meadow',
    short: 'Meadow',
    url: '/themes/bg-meadow.jpg',
    light: {
      '--shell-bg': '#f1fbf5',
      '--panel-bg': '#ffffff',
      '--panel-glass': 'rgba(255, 255, 255, 0.88)',
      '--panel-alt': '#dcfce7',
      '--ink': '#0c2618',
      '--border-line': '#0c2618',
      '--text-main': '#0c2618',
      '--text-muted': '#476e5a',
      '--btn-primary-bg': '#34d399',
      '--btn-primary-text': '#052e1e',
      '--btn-sec-bg': '#ffffff',
      '--btn-acc-bg': '#0284c7',
      '--btn-acc-text': '#ffffff',
      '--bubble-in': 'rgba(255, 255, 255, 0.95)',
      '--bubble-in-text': '#0c2618',
      '--bubble-out': '#bbf7d0',
      '--bubble-out-text': '#052e16',
      '--scrim-rgb': '241, 251, 245',
      '--chip-highlight': '#bae6fd',
    },
    dark: {
      '--shell-bg': '#071a14',
      '--panel-bg': '#0e2920',
      '--panel-glass': 'rgba(14, 41, 32, 0.88)',
      '--panel-alt': '#153a2e',
      '--ink': '#030a07',
      '--border-line': '#245947',
      '--text-main': '#ecfdf5',
      '--text-muted': '#86efac',
      '--btn-primary-bg': '#4ade80',
      '--btn-primary-text': '#052e16',
      '--btn-sec-bg': '#153a2e',
      '--btn-acc-bg': '#0ea5e9',
      '--btn-acc-text': '#041a2b',
      '--bubble-in': 'rgba(14, 41, 32, 0.94)',
      '--bubble-in-text': '#ecfdf5',
      '--bubble-out': '#15803d',
      '--bubble-out-text': '#ffffff',
      '--scrim-rgb': '7, 26, 20',
      '--chip-highlight': '#6ee7b7',
    },
  },
};

export const BLEND_MODES = [
  { key: 'soft', name: 'Soft', mid: '0.42', edge: '0.88' },
  { key: 'clear', name: 'Clear', mid: '0.16', edge: '0.68' },
  { key: 'subtle', name: 'Subtle', mid: '0.72', edge: '0.96' },
];

export function applySceneCssVariables({
  sceneKey = 'shrine',
  darkMode = false,
  customWallpaperUrl = '',
  customColors = null,
  blendModeKey = 'soft',
} = {}) {
  const root = document.documentElement;
  root.classList.toggle('dark', darkMode);

  const scene = SCENE_PALETTES[sceneKey] || SCENE_PALETTES.shrine;
  const modeTokens = darkMode ? scene.dark : scene.light;
  const tokens = customColors ? { ...modeTokens, ...customColors } : modeTokens;

  const bgUrl = customWallpaperUrl || scene.url;
  root.style.setProperty('--bg-image', `url("${bgUrl}")`);
  Object.entries(tokens).forEach(([prop, val]) => {
    root.style.setProperty(prop, val);
  });

  const blend = BLEND_MODES.find((b) => b.key === blendModeKey) || BLEND_MODES[0];
  root.style.setProperty('--scrim-alpha', blend.mid);
  root.style.setProperty('--edge-alpha', blend.edge);
}

/**
 * Extracts a vibrant accent & soft tint from any custom uploaded wallpaper
 * so the entire app automatically adapts to user-uploaded backgrounds too.
 */
export function extractPaletteFromImage(imageUrl, darkMode = false) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 24;
        canvas.height = 24;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, 24, 24);
        const { data } = ctx.getImageData(0, 0, 24, 24);

        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let bestSat = -1;
        let accent = [52, 211, 153];

        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          rSum += r;
          gSum += g;
          bSum += b;

          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const lum = (max + min) / 510;
          const sat = max === 0 ? 0 : (max - min) / max;
          if (sat > bestSat && lum > 0.25 && lum < 0.85) {
            bestSat = sat;
            accent = [r, g, b];
          }
        }

        const count = data.length / 4;
        const avgR = Math.round(rSum / count);
        const avgG = Math.round(gSum / count);
        const avgB = Math.round(bSum / count);

        const [ar, ag, ab] = accent;
        const lumAccent = (0.299 * ar + 0.587 * ag + 0.114 * ab) / 255;
        const primaryHex = `rgb(${ar}, ${ag}, ${ab})`;
        const primaryText = lumAccent > 0.58 ? '#111827' : '#ffffff';

        if (darkMode) {
          resolve({
            '--btn-primary-bg': primaryHex,
            '--btn-primary-text': primaryText,
            '--bubble-out': `rgba(${Math.max(20, ar - 30)}, ${Math.max(20, ag - 30)}, ${Math.max(20, ab - 30)}, 0.95)`,
            '--bubble-out-text': primaryText,
            '--scrim-rgb': `${Math.min(35, Math.round(avgR * 0.25))}, ${Math.min(35, Math.round(avgG * 0.25))}, ${Math.min(45, Math.round(avgB * 0.25))}`,
          });
        } else {
          resolve({
            '--btn-primary-bg': primaryHex,
            '--btn-primary-text': primaryText,
            '--bubble-out': `rgba(${Math.min(255, Math.round(ar * 0.35 + 165))}, ${Math.min(255, Math.round(ag * 0.35 + 165))}, ${Math.min(255, Math.round(ab * 0.35 + 165))}, 0.95)`,
            '--bubble-out-text': '#111827',
            '--scrim-rgb': `${Math.min(255, Math.round(avgR * 0.15 + 215))}, ${Math.min(255, Math.round(avgG * 0.15 + 215))}, ${Math.min(255, Math.round(avgB * 0.15 + 215))}`,
          });
        }
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = imageUrl;
  });
}
