import React from 'react';

export const MOODS = {
  chill: {
    key: 'chill',
    name: 'Chill',
    emoji: '😌',
    label: 'Mood: Chill',
    bg: '#A7F3D0',
  },
  hyped: {
    key: 'hyped',
    name: 'Hyped',
    emoji: '🤩',
    label: 'Mood: Hyped',
    bg: '#38BDF8',
  },
  focused: {
    key: 'focused',
    name: 'Focused',
    emoji: '😎',
    label: 'Mood: Focused',
    bg: '#C8F328',
  },
  gamer: {
    key: 'gamer',
    name: 'Gamer',
    emoji: '🎮',
    label: 'Mood: Gamer',
    bg: '#FB7185',
  },
  sleepy: {
    key: 'sleepy',
    name: 'Sleepy',
    emoji: '😴',
    label: 'Mood: Sleepy',
    bg: '#A78BFA',
  },
  cozy: {
    key: 'cozy',
    name: 'Cozy',
    emoji: '🥰',
    label: 'Mood: Cozy',
    bg: '#FDBA74',
  },
};

const AVATAR_THEMES = [
  { frame: '#6344F5', face: '#FDE68A', accent: '#38BDF8', accessory: 'antenna' },
  { frame: '#0EA5E9', face: '#FBCFE8', accent: '#FFD426', accessory: 'ears' },
  { frame: '#FB7185', face: '#A7F3D0', accent: '#6344F5', accessory: 'cap' },
  { frame: '#10B981', face: '#BAE6FD', accent: '#FB923C', accessory: 'horns' },
  { frame: '#F59E0B', face: '#DDD6FE', accent: '#22C55E', accessory: 'headphones' },
  { frame: '#8B5CF6', face: '#FED7AA', accent: '#38BDF8', accessory: 'sprout' },
];

function hashString(str = '') {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function MoodAvatar({ mood = 'chill', className = 'w-7 h-7', palette = null }) {
  const m = MOODS[mood] ? mood : 'chill';
  const faceColor = palette?.face || MOODS[m].bg;
  const accColor = palette?.accent || '#FFD426';
  const accessory = palette?.accessory || 'antenna';

  return (
    <svg className={className} viewBox="0 0 24 24" fill="none">
      {/* Unique Character Accessory */}
      {accessory === 'antenna' && (
        <>
          <path d="M9 3L10.5 6M15 3L13.5 6" stroke="#17172B" strokeWidth="2" strokeLinecap="round" />
          <circle cx="9" cy="2.8" r="1.2" fill={accColor} stroke="#17172B" strokeWidth="1.2" />
        </>
      )}
      {accessory === 'ears' && (
        <>
          <circle cx="6.5" cy="6.5" r="2.6" fill={accColor} stroke="#17172B" strokeWidth="1.8" />
          <circle cx="17.5" cy="6.5" r="2.6" fill={accColor} stroke="#17172B" strokeWidth="1.8" />
        </>
      )}
      {accessory === 'cap' && (
        <>
          <path d="M5 7C5 4.2 8 2.8 12 2.8C16 2.8 19 4.2 19 7H5Z" fill={accColor} stroke="#17172B" strokeWidth="1.8" />
          <path d="M16 6.8H21" stroke="#17172B" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
      {accessory === 'horns' && (
        <>
          <path d="M6.5 6.5L5 2.5L9.5 5.5" fill={accColor} stroke="#17172B" strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M17.5 6.5L19 2.5L14.5 5.5" fill={accColor} stroke="#17172B" strokeWidth="1.7" strokeLinejoin="round" />
        </>
      )}
      {accessory === 'headphones' && (
        <>
          <path d="M3.5 13V10a8.5 8.5 0 0 1 17 0v3" stroke="#17172B" strokeWidth="2" />
          <rect x="2.2" y="10.5" width="2.4" height="4.5" rx="1" fill={accColor} stroke="#17172B" strokeWidth="1.4" />
          <rect x="19.4" y="10.5" width="2.4" height="4.5" rx="1" fill={accColor} stroke="#17172B" strokeWidth="1.4" />
        </>
      )}
      {accessory === 'sprout' && (
        <>
          <path d="M12 6V2.5" stroke="#17172B" strokeWidth="1.8" strokeLinecap="round" />
          <ellipse cx="14.5" cy="3" rx="2.5" ry="1.3" fill="#34D399" stroke="#17172B" strokeWidth="1.4" />
        </>
      )}

      {/* Main Character Head */}
      <rect x="4" y="6" width="16" height="13" rx="5.5" fill={faceColor} stroke="#17172B" strokeWidth="2" />

      {/* Mood Facial Expressions */}
      {m === 'hyped' && (
        <>
          <path d="M8 11.5l1.5-1.6L11 11.5M13 11.5l1.5-1.6L16 11.5" stroke="#17172B" strokeWidth="2" strokeLinecap="round" />
          <path d="M9 14.5c1 2.2 5 2.2 6 0H9z" fill="#FB7185" stroke="#17172B" strokeWidth="1.5" />
        </>
      )}
      {m === 'focused' && (
        <>
          <rect x="6" y="9.5" width="5" height="3.5" rx="1.1" fill="#17172B" />
          <rect x="13" y="9.5" width="5" height="3.5" rx="1.1" fill="#17172B" />
          <path d="M11 11h2M9.5 15.5h5" stroke="#17172B" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {m === 'gamer' && (
        <>
          <circle cx="9.5" cy="11.8" r="1.4" fill="#17172B" />
          <circle cx="14.5" cy="11.8" r="1.4" fill="#17172B" />
          <path d="M9 15.2c1.2 1 4.8 1 6 0" stroke="#17172B" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {m === 'sleepy' && (
        <>
          <path d="M8 12h3M13 12h3" stroke="#17172B" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="15.5" r="1.3" fill="#17172B" />
        </>
      )}
      {m === 'cozy' && (
        <>
          <circle cx="9.5" cy="11.4" r="1.3" fill="#17172B" />
          <circle cx="14.5" cy="11.4" r="1.3" fill="#17172B" />
          <circle cx="7.4" cy="14" r="1.3" fill="#FB7185" />
          <circle cx="16.6" cy="14" r="1.3" fill="#FB7185" />
          <path d="M10 15c1 1 3 1 4 0" stroke="#17172B" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {m === 'chill' && (
        <>
          <circle cx="9.5" cy="11.6" r="1.4" fill="#17172B" />
          <circle cx="14.5" cy="11.6" r="1.4" fill="#17172B" />
          <path d="M9.5 15c1.3 1.4 3.7 1.4 5 0" stroke="#17172B" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

/**
 * Expressive Cartoon Avatar Badge for Contacts in Sidebar, Chat Header & Modals.
 * Combines a unique per-user color & cartoon companion accessory with their photo (if set)
 * and live online + mood indicator badges.
 */
export function ContactAvatar({ user, size = 'md', showStatus = true }) {
  const palette = AVATAR_THEMES[hashString(user?.uid || user?.displayName || 'vox') % AVATAR_THEMES.length];
  const moodKey = user?.mood && MOODS[user.mood] ? user.mood : 'chill';
  const moodObj = MOODS[moodKey];

  const boxSize = size === 'sm' ? 'w-9 h-9' : size === 'lg' ? 'w-12 h-12' : 'w-11 h-11';
  const iconSize = size === 'sm' ? 'w-6 h-6' : size === 'lg' ? 'w-8 h-8' : 'w-8 h-8';

  return (
    <div className="relative shrink-0">
      <div
        className={`${boxSize} rounded-2xl border-2 overflow-hidden flex items-center justify-center shadow-[2px_2px_0px_var(--ink)]`}
        style={{
          borderColor: 'var(--border-line)',
          background: user?.photoURL ? 'var(--panel-bg)' : palette.frame,
        }}
      >
        {user?.photoURL ? (
          <img
            src={user.photoURL}
            alt={user.displayName || 'User'}
            className="w-full h-full object-cover"
          />
        ) : (
          <MoodAvatar mood={moodKey} palette={palette} className={iconSize} />
        )}
      </div>

      {/* Live Mood Emoji Pill on Top-Left */}
      {showStatus && (
        <span
          title={moodObj.label}
          className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full border-[1.5px] border-[#17172b] bg-white flex items-center justify-center text-[10px] leading-none shadow-sm"
        >
          {moodObj.emoji}
        </span>
      )}

      {/* Online Status Dot on Bottom-Right */}
      {showStatus && user?.isOnline === true && (
        <span
          title="Online"
          className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-[#17172b]"
        />
      )}
    </div>
  );
}
