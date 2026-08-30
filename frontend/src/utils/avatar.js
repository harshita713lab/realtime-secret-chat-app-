// Utility for generating clean, fail-safe user avatars & initial badges

export function getSafeAvatarUrl(name = 'User', avatarUrl) {
  if (avatarUrl && avatarUrl.startsWith('http') && !avatarUrl.includes('broken')) {
    return avatarUrl;
  }
  const cleanName = encodeURIComponent(name || 'User');
  return `https://api.dicebear.com/7.x/bottts/svg?seed=${cleanName}`;
}

export function handleAvatarError(e, name = 'User') {
  e.target.onerror = null;
  const initial = name ? name.trim().charAt(0).toUpperCase() : 'U';
  e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=6366f1&color=ffffff&bold=true&size=128`;
}
